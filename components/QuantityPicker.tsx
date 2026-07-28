"use client";

export function QuantityPicker({
  quantity,
  onChange
}: {
  quantity: number;
  onChange: (q: number) => void;
}) {
  return (
    <div>
      <label className="mb-2 block font-mono text-xs uppercase tracking-widest text-steel-400">Cantidad</label>
      <div className="inline-flex items-center rounded-md border border-steel-600">
        <button
          type="button"
          onClick={() => onChange(Math.max(1, quantity - 1))}
          className="px-3 py-2 text-steel-200 hover:text-laser"
          aria-label="Restar"
        >
          −
        </button>
        <input
          type="number"
          min={1}
          value={quantity}
          onChange={(e) => onChange(Math.max(1, parseInt(e.target.value) || 1))}
          className="w-16 bg-transparent text-center font-mono text-steel-100 outline-none"
        />
        <button
          type="button"
          onClick={() => onChange(quantity + 1)}
          className="px-3 py-2 text-steel-200 hover:text-laser"
          aria-label="Sumar"
        >
          +
        </button>
      </div>
    </div>
  );
}
