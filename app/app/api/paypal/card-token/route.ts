import { NextResponse } from "next/server";
import { isCardTestEnabled } from "@/lib/card-test";
import { getPayPalBrowserToken } from "@/lib/paypal";

export const runtime = "nodejs";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  if (!isCardTestEnabled()) return NextResponse.json({ code: "NOT_AVAILABLE" }, { status: 404, headers });
  try {
    return NextResponse.json({ clientToken: await getPayPalBrowserToken() }, { headers });
  } catch {
    return NextResponse.json({ code: "TOKEN_UNAVAILABLE" }, { status: 502, headers });
  }
}
