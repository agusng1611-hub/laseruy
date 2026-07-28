"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartFile {
  filename: string;
  mime: string;
  contentBase64: string;
}

export interface CartItem {
  id: string;
  kind: "upload" | "template";
  label: string;
  materialId: string;
  materialLabel: string;
  thicknessMm: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  cutLengthMm: number;
  widthMm: number;
  heightMm: number;
  previewDataUri: string;
  templateJson?: Record<string, unknown>;
  sourceFile?: CartFile | null;
  dxfFile?: CartFile | null;
}

interface CartState {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clear: () => void;
  total: () => number;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item) => set((state) => ({ items: [...state.items, item] })),
      removeItem: (id) => set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
      updateQuantity: (id, quantity) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.id === id
              ? {
                  ...i,
                  quantity,
                  totalPrice: Math.round((i.totalPrice / i.quantity) * quantity)
                }
              : i
          )
        })),
      clear: () => set({ items: [] }),
      total: () => get().items.reduce((sum, i) => sum + i.totalPrice, 0)
    }),
    { name: "laseruy-cart" }
  )
);
