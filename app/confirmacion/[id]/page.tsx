"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatUyu } from "@/lib/format";

interface OrderFile {
  id: string;
  kind: string;
  filename: string;
}
interface OrderItem {
  id: string;
  label: string;
  material_id: string;
  thickness_mm: number;
  quantity: number;
  total_price: number;
  files: OrderFile[];
}
interface Order {
  id: string;
  customer_name: string;
  customer_email: string;
  total_price: number;
  delivery: string;
  created_at: string;
  items: OrderItem[];
}

export default function ConfirmacionPage({ params }: { params: { id: string } }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/orders/${params.id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.ok) setOrder(data.order);
        else setError(data.error || "Pedido no encontrado.");
      });
  }, [params.id]);

  if (error) {
    return <div className="mx-auto max-w-xl px-5 py-20 text-center text-steel-300">{error}</div>;
  }
  if (!order) {
    return <div className="mx-auto max-w-xl px-5 py-20 text-center text-steel-400">Cargando pedido…</div>;
  }

  return (
    <div className="mx-auto max-w-2xl px-5 py-16">
      <div className="corner-ticks rounded-lg border border-steel-700 bg-steel-900 p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-laser text-2xl text-laser">
          ✓
        </div>
        <h1 className="mt-5 font-display text-2xl font-bold text-steel-100">¡Pedido recibido!</h1>
        <p className="mt-2 text-steel-300">
          Tu pedido <span className="font-mono text-steel-100">#{order.id}</span> quedó registrado. Te vamos a
          contactar a <span className="text-steel-100">{order.customer_email}</span> para coordinar la entrega.
        </p>
        <p className="mt-1 font-mono text-xs uppercase tracking-widest text-laser">{order.delivery}</p>
      </div>

      <div className="mt-8 rounded-lg border border-steel-700 bg-steel-900 p-6">
        <p className="mb-4 font-mono text-xs uppercase tracking-widest text-steel-400">Detalle del pedido</p>
        <div className="space-y-3">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between text-sm">
              <div>
                <p className="text-steel-100">
                  {item.label} × {item.quantity}
                </p>
                <p className="font-mono text-xs text-steel-500">
                  {item.material_id} · {item.thickness_mm} mm
                </p>
              </div>
              <span className="font-mono text-steel-200">{formatUyu(item.total_price)}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-between border-t border-steel-700 pt-4">
          <span className="font-semibold text-steel-100">Total</span>
          <span className="font-display text-xl font-bold text-laser">{formatUyu(order.total_price)}</span>
        </div>
      </div>

      <Link href="/" className="mt-8 block text-center text-sm text-steel-400 underline hover:text-steel-200">
        Volver al inicio
      </Link>
    </div>
  );
}
