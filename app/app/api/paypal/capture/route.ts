import { createHash, randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { isCardTestEnabled } from "@/lib/card-test";
import { decryptCheckoutSession, signPaymentReceipt } from "@/lib/payment-session";
import { paypalRequest } from "@/lib/paypal";
import { canonicalHondaAcuraBrand, lookupHondaAcura } from "@/lib/honda-acura-lookup";

export const runtime = "nodejs";

function makeReference(orderId: string, isolatedTest: boolean) {
  if (isolatedTest) return "ASC-TEST-" + createHash("sha256").update(orderId).digest("hex").slice(0, 16).toUpperCase();
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const random = randomUUID().split("-")[0].toUpperCase();
  return `ASC-${date}-${random}`;
}

function getPublicSiteUrl(request: NextRequest) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  if (configured) return configured;
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  if (forwardedHost) return `${forwardedProto}://${forwardedHost}`;
  return request.nextUrl.origin;
}

function supabaseConfig(card = false) {
  const url = card ? process.env.SUPABASE_CARD_TEST_URL : process.env.SUPABASE_URL;
  const secretKey = card ? process.env.SUPABASE_CARD_TEST_SECRET_KEY : process.env.SUPABASE_SECRET_KEY;
  const legacyKey = card ? undefined : process.env.SUPABASE_SERVICE_ROLE_KEY;
  const apiKey = secretKey || legacyKey;
  if (!url || !apiKey) throw new Error("SUPABASE_NOT_CONFIGURED");
  const headers: Record<string, string> = { apikey: apiKey, "Content-Type": "application/json" };
  if (!secretKey && legacyKey) headers.Authorization = `Bearer ${legacyKey}`;
  return { url: url.replace(/\/$/, ""), headers };
}

async function findExistingReference(orderId: string, card: boolean) {
  const { url, headers } = supabaseConfig(card);
  const endpoint = new URL(`${url}/rest/v1/code_requests`);
  endpoint.searchParams.set("paypal_order_id", `eq.${orderId}`);
  endpoint.searchParams.set("select", "reference");
  endpoint.searchParams.set("limit", "1");
  const response = await fetch(endpoint, { headers, cache: "no-store" });
  if (!response.ok) {
    if (card) throw new Error("TEST_DATABASE_UNAVAILABLE");
    return "";
  }
  const rows = await response.json();
  return Array.isArray(rows) && rows[0]?.reference ? String(rows[0].reference) : "";
}

function extractCompletedCapture(order: any) {
  const captures = order?.purchase_units?.flatMap((unit: any) => unit?.payments?.captures || []) || [];
  return captures.find((capture: any) => capture?.status === "COMPLETED") || null;
}

function splitVehicle(value: unknown) {
  const text = String(value ?? "").trim();
  const match = text.match(/^(19|20)\d{2}\s+(.+)$/);
  return {
    year: match ? Number(match[0].slice(0, 4)) : null,
    model: match ? match[2].trim() : text,
  };
}

async function saveAutomaticCode(reference: string, code: string) {
  const { url, headers } = supabaseConfig();
  const endpoint = new URL(`${url}/rest/v1/code_requests`);
  endpoint.searchParams.set("reference", `eq.${reference}`);
  const response = await fetch(endpoint, {
    method: "PATCH",
    headers: { ...headers, Prefer: "return=minimal" },
    body: JSON.stringify({
      stereo_code: code,
      code_updated_at: new Date().toISOString(),
      status: "processing",
    }),
    cache: "no-store",
  });
  if (!response.ok) {
    console.error("Automatic code save failed", response.status, await response.text());
    return false;
  }
  return true;
}

export function GET(request: NextRequest) {
  return finish(request, request.nextUrl.searchParams.get("token") || "", false);
}

export async function POST(request: NextRequest) {
  if (!isCardTestEnabled()) return NextResponse.json({ code: "NOT_AVAILABLE" }, { status: 404 });
  if (request.headers.get("sec-fetch-site") === "cross-site") return NextResponse.json({ code: "INVALID_ORIGIN" }, { status: 403 });
  const data = await request.json().catch(() => null);
  return finish(request, typeof data?.orderId === "string" ? data.orderId : "", true);
}

async function finish(request: NextRequest, orderId: string, card: boolean) {
  const isolatedTest = card || isCardTestEnabled();
  const cookieName = card ? "asc_paypal_card_test" : "asc_paypal_checkout";
  const cookie = request.cookies.get(cookieName)?.value || "";
  function finishResponse(path: string) {
    const outcome = new URL(path, "https://example.invalid").searchParams;
    const reference = outcome.get("reference");
    if (reference) {
      if (isolatedTest) path += "&test=1";
      path += "&proof=" + signPaymentReceipt(reference, isolatedTest);
    }
    if (card && !reference) {
      const code = outcome.get("error") || "payment";
      // Keep the session so confirmation can be retried for the same order.
      return NextResponse.json({ code }, { status: code === "session" ? 409 : 502, headers: { "Cache-Control": "no-store" } });
    }
    const response = card
      ? NextResponse.json({ url: path }, { headers: { "Cache-Control": "no-store" } })
      : NextResponse.redirect(new URL(path, getPublicSiteUrl(request)));
    response.cookies.set(cookieName, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
    return response;
  }
  if (!/^[A-Za-z0-9]{8,64}$/.test(orderId) || !cookie) return finishResponse("/payment-success?error=session");

  let session;
  try {
    session = decryptCheckoutSession(cookie);
  } catch {
    return finishResponse("/payment-success?error=session");
  }

  if (session.orderId !== orderId || (session.method === "card") !== card) return finishResponse("/payment-success?error=session");

  const canonicalBrand = canonicalHondaAcuraBrand(session.detectedBrand);
  if (!canonicalBrand) return finishResponse(`/payment-success?error=unsupported&lang=${session.language}`);
  const brand = canonicalBrand === "honda" ? "Honda" : "Acura";

  try {
    const existingReference = await findExistingReference(orderId, isolatedTest);
    if (existingReference) return finishResponse(`/payment-success?reference=${encodeURIComponent(existingReference)}&lang=${session.language}`);

    let orderData: any;
    const captureResponse = await paypalRequest(`/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
      method: "POST",
      headers: { "PayPal-Request-Id": `cap-${orderId}`.slice(0, 25) },
      body: "{}",
    });
    orderData = await captureResponse.json();

    if (!captureResponse.ok) {
      const orderResponse = await paypalRequest(`/v2/checkout/orders/${encodeURIComponent(orderId)}`, { method: "GET" });
      if (!orderResponse.ok) return finishResponse(`/payment-success?error=payment&lang=${session.language}`);
      orderData = await orderResponse.json();
    }

    const capture = extractCompletedCapture(orderData);
    const expectedCents = Math.round(Number(session.amountUsd) * 100);
    const paidCents = Math.round(Number(capture?.amount?.value) * 100);
    const paidCurrency = String(capture?.amount?.currency_code || "").toUpperCase();

    if (orderData?.status !== "COMPLETED" || !capture?.id || paidCurrency !== "USD" || !Number.isFinite(paidCents) || paidCents !== expectedCents) {
      return finishResponse(`/payment-success?error=payment&lang=${session.language}`);
    }

    const reference = makeReference(orderId, isolatedTest);
    const vehicle = splitVehicle(session.radioFamily);
    const { url, headers } = supabaseConfig(isolatedTest);
    const insertResponse = await fetch(`${url}/rest/v1/code_requests`, {
      method: "POST",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify({
        reference,
        serial: session.serial,
        year: vehicle.year,
        brand,
        model: vehicle.model || null,
        phone: session.phone || null,
        email: session.email,
        vin: session.vin || null,
        postal_code: session.postalCode || null,
        language: session.language,
        status: "new",
        priority_sms: session.prioritySms,
        payment_status: "paid",
        payment_provider: "paypal",
        paypal_order_id: orderId,
        paypal_capture_id: String(capture.id),
        amount_total: paidCents,
        currency: "usd",
        paid_at: new Date().toISOString(),
      }),
      cache: "no-store",
    });

    if (!insertResponse.ok) {
      const duplicateReference = await findExistingReference(orderId, isolatedTest);
      if (duplicateReference) return finishResponse(`/payment-success?reference=${encodeURIComponent(duplicateReference)}&lang=${session.language}`);
      console.error("Supabase PayPal insert failed", insertResponse.status);
      return finishResponse(`/payment-success?error=save&lang=${session.language}`);
    }

    if (!isolatedTest) try {
      const lookup = await lookupHondaAcura({
        brand: canonicalBrand,
        serial: String(session.serial || "").trim(),
        vin: String(session.vin || "").trim().toUpperCase(),
        postalCode: String(session.postalCode || "").trim().toUpperCase(),
        phone: String(session.phone || "").trim(),
        email: String(session.email || "").trim(),
        year: vehicle.year,
        model: vehicle.model || undefined,
      });
      if (lookup.status === "found" && lookup.code) {
        await saveAutomaticCode(reference, lookup.code);
      } else {
        console.info("Honda/Acura automatic lookup pending", reference, lookup.status, lookup.reason);
      }
    } catch (lookupError) {
      console.error("Honda/Acura automatic lookup failed", lookupError instanceof Error ? lookupError.message : "unknown");
    }

    return finishResponse(`/payment-success?reference=${encodeURIComponent(reference)}&lang=${session.language}`);
  } catch (error) {
    console.error("PayPal capture flow failed", error instanceof Error ? error.message : "unknown");
    return finishResponse(`/payment-success?error=payment&lang=${session.language}`);
  }
}
