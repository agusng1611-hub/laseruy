"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart-store";
import { formatUyu } from "@/lib/format";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, total, clear } = useCart();
  const [mounted, setMounted] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (mounted && items.length === 0) router.replace("/carrito");
  }, [mounted, items.length, router]);

  if (!mounted || items.length === 0) return null;

  async function handleConfirm() {
    setError(null);
    if (!name.trim() || !email.trim()) {
      setError("Completá nombre y email.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name,
          customerEmail: email,
          items: items.map((i) => ({
            kind: i.kind,
            label: i.label,
            materialId: i.materialId,
            thicknessMm: i.thicknessMm,
            quantity: i.quantity,
            cutLengthMm: i.cutLengthMm,
            widthMm: i.widthMm,
            heightMm: i.heightMm,
            templateJson: i.templateJson,
            sourceFile: i.sourceFile ?? null,
            dxfFile: i.dxfFile ?? null
          }))
        })
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.error || "No se pudo confirmar el pedido.");
        setLoading(false);
        return;
      }
      clear();
      router.push(`/confirmacion/${data.orderId}`);
    } catch {
      setError("No se pudo conectar con el servidor.");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-5 py-12">
      <h1 className="font-display text-3xl font-bold text-steel-100">Checkout</h1>

      <div className="mt-8 space-y-4">
        <div>
          <label className="mb-2 block font-mono text-xs uppercase tracking-widest text-steel-400">Nombre</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-md border border-steel-600 bg-steel-950 px-3 py-2.5 text-steel-100 outline-none focus:border-laser"
            placeholder="Tu nombre"
          />
        </div>
        <div>
          <label className="mb-2 block font-mono text-xs uppercase tracking-widest text-steel-400">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-steel-600 bg-steel-950 px-3 py-2.5 text-steel-100 outline-none focus:border-laser"
            placeholder="tu@email.com"
          />
        </div>
      </div>

      <div className="mt-8 rounded-lg border border-steel-700 bg-steel-900 p-5">
        <p className="mb-3 font-mono text-xs uppercase tracking-widest text-steel-400">Resumen del pedido</p>
        <div className="space-y-2">
          {items.map((i) => (
            <div key={i.id} className="flex justify-between text-sm">
              <span className="text-steel-300">
                {i.label} × {i.quantity}
              </span>
              <span className="font-mono text-steel-100">{formatUyu(i.totalPrice)}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-between border-t border-steel-700 pt-4">
          <span className="font-semibold text-steel-100">Total</span>
          <span className="font-display text-xl font-bold text-laser">{formatUyu(total())}</span>
        </div>
      </div>

      <p className="mt-4 text-sm text-steel-400">
        La entrega queda a coordinar luego de confirmar el pedido.
      </p>

      {error && <p className="mt-4 text-sm text-laser-glow">{error}</p>}

      <button
        onClick={handleConfirm}
        disabled={loading}
        className="mt-6 w-full rounded-lg bg-laser px-6 py-3 font-medium text-white transition hover:bg-laser-dim disabled:opacity-50"
      >
        {loading ? "Confirmando…" : "Confirmar pedido"}
      </button>
    </div>
  );
}
