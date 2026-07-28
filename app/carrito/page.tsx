"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart-store";
import { formatUyu } from "@/lib/format";
import { getMaterial } from "@/lib/materials";

export default function CarritoPage() {
  const { items, removeItem, updateQuantity, total } = useCart();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) return null;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-steel-100">Tu carrito está vacío</h1>
        <p className="mt-2 text-steel-400">Subí un archivo o creá una pieza para empezar a cotizar.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/subir-archivo" className="rounded-lg bg-laser px-5 py-2.5 font-medium text-white">
            Subir archivo
          </Link>
          <Link href="/crear-pieza" className="rounded-lg border border-steel-500 px-5 py-2.5 font-medium text-steel-100">
            Crear pieza
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="font-display text-3xl font-bold text-steel-100">Carrito</h1>

      <div className="mt-8 space-y-4">
        {items.map((item) => (
          <div key={item.id} className="flex items-center gap-4 rounded-lg border border-steel-700 bg-steel-900 p-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md border border-steel-700 bg-steel-950">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.previewDataUri} alt="" className="max-h-full max-w-full" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-steel-100">{item.label}</p>
              <p className="font-mono text-xs text-steel-400">
                {getMaterial(item.materialId)?.label ?? item.materialId} · {item.thicknessMm} mm ·{" "}
                {item.widthMm.toFixed(0)}×{item.heightMm.toFixed(0)} mm
              </p>
              <div className="mt-2 flex items-center gap-3">
                <div className="inline-flex items-center rounded-md border border-steel-600">
                  <button
                    className="px-2 py-1 text-steel-300 hover:text-laser"
                    onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                  >
                    −
                  </button>
                  <span className="w-8 text-center font-mono text-sm">{item.quantity}</span>
                  <button
                    className="px-2 py-1 text-steel-300 hover:text-laser"
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                  >
                    +
                  </button>
                </div>
                <button onClick={() => removeItem(item.id)} className="text-xs text-steel-500 underline hover:text-laser">
                  Quitar
                </button>
              </div>
            </div>
            <p className="shrink-0 font-mono font-semibold text-steel-100">{formatUyu(item.totalPrice)}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between border-t border-steel-700 pt-6">
        <span className="font-display text-lg font-bold text-steel-100">Total</span>
        <span className="font-display text-2xl font-bold text-laser">{formatUyu(total())}</span>
      </div>

      <Link
        href="/checkout"
        className="mt-6 block w-full rounded-lg bg-laser px-6 py-3 text-center font-medium text-white transition hover:bg-laser-dim"
      >
        Continuar al checkout
      </Link>
    </div>
  );
}
