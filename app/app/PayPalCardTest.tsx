"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

export type CardSession = {
  createCardFieldsComponent(options: { type: "number" | "expiry" | "cvv"; placeholder: string }): HTMLElement;
  submit(orderId: string): Promise<{ state: string; data?: { orderId?: string; liabilityShift?: string } }>;
};

type CardSdk = {
  findEligibleMethods(): Promise<{ isEligible(method: string): boolean }>;
  createCardFieldsOneTimePaymentSession(): CardSession;
};

export default function PayPalCardTest({ onSession, spanish }: {
  onSession: (session: CardSession | null) => void;
  spanish: boolean;
}) {
  const [scriptReady, setScriptReady] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const numberBox = useRef<HTMLDivElement>(null);
  const expiryBox = useRef<HTMLDivElement>(null);
  const cvvBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!scriptReady) return;
    let active = true;
    const boxes = [numberBox.current, expiryBox.current, cvvBox.current] as const;
    async function load() {
      try {
        const response = await fetch("/api/paypal/card-token", { cache: "no-store" });
        const { clientToken } = await response.json();
        if (!response.ok || !clientToken) throw new Error("token_unavailable");
        const { paypal } = window as Window & {
          paypal?: { createInstance(options: { clientToken: string; components: string[]; pageType: string }): Promise<CardSdk> };
        };
        if (!paypal) throw new Error("sdk_unavailable");
        const sdk = await paypal.createInstance({ clientToken, components: ["card-fields"], pageType: "checkout" });
        const methods = await sdk.findEligibleMethods();
        if (!methods.isEligible("advanced_cards")) throw new Error("cards_ineligible");
        if (!active) return;
        const session = sdk.createCardFieldsOneTimePaymentSession();
        const fields = [
          session.createCardFieldsComponent({ type: "number", placeholder: spanish ? "Número de tarjeta" : "Card number" }),
          session.createCardFieldsComponent({ type: "expiry", placeholder: spanish ? "MM/AA" : "MM/YY" }),
          session.createCardFieldsComponent({ type: "cvv", placeholder: "CVV" }),
        ];
        fields.forEach((field, index) => boxes[index]?.replaceChildren(field));
        onSession(session);
        setStatus("ready");
      } catch {
        if (active) {
          onSession(null);
          setStatus("unavailable");
        }
      }
    }
    void load();
    return () => {
      active = false;
      boxes.forEach((box) => box?.replaceChildren());
      onSession(null);
    };
  }, [scriptReady, onSession, spanish]);

  const field = "min-h-12 overflow-hidden rounded-lg border border-slate-300 bg-white p-2";
  return <section className="grid gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4" aria-label={spanish ? "Tarjeta de prueba" : "Test card"}>
    <Script src="https://sandbox.paypal.com/web-sdk/v6/core" strategy="afterInteractive"
      onReady={() => setScriptReady(true)} onError={() => setStatus("unavailable")} />
    <p className="text-sm font-bold text-blue-950">{spanish ? "Modo de prueba de PayPal. No uses una tarjeta real." : "PayPal test mode. Do not use a real card."}</p>
    {status !== "ready" && <p role="status" className="text-sm text-blue-900">{status === "loading"
      ? (spanish ? "Cargando campos seguros…" : "Loading secure fields…")
      : (spanish ? "Tarjeta no disponible en este entorno." : "Card payments are unavailable in this environment.")}</p>}
    <div hidden={status !== "ready"} className="space-y-3">
      <div className={field} ref={numberBox} />
      <div className="grid grid-cols-2 gap-3"><div className={field} ref={expiryBox} /><div className={field} ref={cvvBox} /></div>
    </div>
  </section>;
}
