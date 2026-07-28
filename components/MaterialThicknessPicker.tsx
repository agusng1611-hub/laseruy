"use client";

import { MATERIALS } from "@/lib/materials";

export function MaterialThicknessPicker({
  materialId,
  thicknessMm,
  onChange
}: {
  materialId: string;
  thicknessMm: number;
  onChange: (materialId: string, thicknessMm: number) => void;
}) {
  const material = MATERIALS.find((m) => m.id === materialId) ?? MATERIALS[0];

  return (
    <div>
      <label className="mb-2 block font-mono text-xs uppercase tracking-widest text-steel-400">Material</label>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {MATERIALS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => onChange(m.id, m.thicknesses.some((t) => t.mm === thicknessMm) ? thicknessMm : m.thicknesses[0].mm)}
            className={`rounded-md border px-3 py-2 text-sm transition ${
              m.id === materialId
                ? "border-laser bg-laser/10 text-laser"
                : "border-steel-600 text-steel-200 hover:border-steel-400"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <label className="mb-2 mt-5 block font-mono text-xs uppercase tracking-widest text-steel-400">
        Espesor
      </label>
      <div className="flex gap-2">
        {material.thicknesses.map((t) => (
          <button
            key={t.mm}
            type="button"
            onClick={() => onChange(materialId, t.mm)}
            className={`rounded-md border px-4 py-2 font-mono text-sm transition ${
              t.mm === thicknessMm
                ? "border-laser bg-laser/10 text-laser"
                : "border-steel-600 text-steel-200 hover:border-steel-400"
            }`}
          >
            {t.mm} mm
          </button>
        ))}
      </div>
    </div>
  );
}
