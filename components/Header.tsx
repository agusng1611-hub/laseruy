"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { useCart } from "@/lib/cart-store";

export function Header() {
  const items = useCart((s) => s.items);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const count = mounted ? items.reduce((n, i) => n + i.quantity, 0) : 0;

  return (
    <header className="sticky top-0 z-40 border-b border-steel-700 bg-steel-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <Link href="/" className="shrink-0">
          <Logo className="text-xl" />
        </Link>
        <nav className="flex items-center gap-5 text-sm">
          <Link href="/subir-archivo" className="hidden text-steel-300 hover:text-steel-100 sm:block">
            Subir archivo
          </Link>
          <Link href="/crear-pieza" className="hidden text-steel-300 hover:text-steel-100 sm:block">
            Crear pieza
          </Link>
          <Link
            href="/carrito"
            className="relative rounded-md border border-steel-600 px-3 py-1.5 text-steel-100 transition hover:border-laser hover:text-laser"
          >
            Carrito
            {count > 0 && (
              <span className="ml-2 rounded-full bg-laser px-1.5 py-0.5 font-mono text-xs text-white">
                {count}
              </span>
            )}
          </Link>
        </nav>
      </div>
    </header>
  );
}
