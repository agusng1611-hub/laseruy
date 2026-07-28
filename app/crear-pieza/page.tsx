"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { nanoid } from "nanoid";
import { MaterialThicknessPicker } from "@/components/MaterialThicknessPicker";
import { QuantityPicker } from "@/components/QuantityPicker";
import { calculatePrice } from "@/lib/materials";
import { formatUyu } from "@/lib/format";
import { useCart } from "@/lib/cart-store";

type Shape = "rectangulo" | "circulo" | "arandela";

interface PreviewResult {
  totalCutLengthMm: number;
  widthMm: number;
  heightMm: number;
  previewDataUri: string;
  dxfBase64: string;
  dxfFileName: string;
}

const SHAPES: { id: Shape; label: string; hint: string }[] = [
  { id: "rectangulo", label: "Rectángulo", hint: "Ancho, alto y radio de esquina" },
  { id: "circulo", label: "Círculo", hint: "Diámetro" },
  { id: "arandela", label: "Arandela", hint: "Diámetro exterior e interior" }
];

export default function CrearPiezaPage() {
  const router = useRouter();
  const addItem = useCart((s) => s.addItem);

  const [shape, setShape] = useState<Shape | null>(null);
  const [width, setWidth] = useState(100);
  const [height, setHeight] = useState(60);
  const [cornerRadius, setCornerRadius] = useState(0);
  const [diameter, setDiameter] = useState(100);
  const [outerDiameter, setOuterDiameter] = useState(80);
  const [innerDiameter, setInnerDiameter] = useState(30);
  const [text, setText] = useState("");

  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [materialId, setMaterialId] = useState("acero");
  const [thicknessMm, setThicknessMm] = useState(1);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  async function confirmChanges() {
    if (!shape) return;
    setLoading(true);
    setError(null);
    setPreview(null);
    setAdded(false);
    try {
      const body =
        shape === "rectangulo"
          ? { shape, width, height, cornerRadius, text }
          : shape === "circulo"
          ? { shape, diameter, text }
          : { shape, outerDiameter, innerDiameter, text };

      const res = await fetch("/api/quote/template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.error || "No se pudo generar la pieza.");
      } else {
        setPreview(data);
      }
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  }

  const price = preview
    ? calculatePrice({ totalCutLengthMm: preview.totalCutLengthMm, materialId, thicknessMm, quantity })
    : 0;

  function handleAddToCart() {
    if (!preview || !shape) return;
    const shapeLabel = SHAPES.find((s) => s.id === shape)?.label ?? shape;
    addItem({
      id: nanoid(10),
      kind: "template",
      label: text ? `${shapeLabel} con texto "${text}"` : shapeLabel,
      materialId,
      materialLabel: materialId,
      thicknessMm,
      quantity,
      unitPrice: Math.round(price / quantity),
      totalPrice: price,
      cutLengthMm: preview.totalCutLengthMm,
      widthMm: preview.widthMm,
      heightMm: preview.heightMm,
      previewDataUri: preview.previewDataUri,
      templateJson:
        shape === "rectangulo"
          ? { shape, width, height, cornerRadius, text }
          : shape === "circulo"
          ? { shape, diameter, text }
          : { shape, outerDiameter, innerDiameter, text },
      dxfFile: { filename: preview.dxfFileName, mime: "application/dxf", contentBase64: preview.dxfBase64 }
    });
    setAdded(true);
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-12">
      <p className="font-mono text-xs uppercase tracking-widest text-laser">Crear una pieza</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-steel-100 sm:text-4xl">
        Armá tu pieza desde una plantilla
      </h1>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {SHAPES.map((s) => (
          <button
            key={s.id}
            onClick={() => {
              setShape(s.id);
              setPreview(null);
              setAdded(false);
            }}
            className={`corner-ticks rounded-lg border p-5 text-left transition ${
              shape === s.id ? "border-laser bg-laser/5" : "border-steel-700 bg-steel-900 hover:border-steel-500"
            }`}
          >
            <p className="font-display text-lg font-bold text-steel-100">{s.label}</p>
            <p className="mt-1 text-sm text-steel-400">{s.hint}</p>
          </button>
        ))}
      </div>

      {shape && (
        <div className="mt-8 grid gap-8 sm:grid-cols-2">
          <div className="space-y-4 rounded-lg border border-steel-700 bg-steel-900 p-6">
            {shape === "rectangulo" && (
              <>
                <NumberField label="Ancho (mm)" value={width} onChange={setWidth} />
                <NumberField label="Alto (mm)" value={height} onChange={setHeight} />
                <NumberField label="Radio de esquina (mm)" value={cornerRadius} onChange={setCornerRadius} min={0} />
              </>
            )}
            {shape === "circulo" && <NumberField label="Diámetro (mm)" value={diameter} onChange={setDiameter} />}
            {shape === "arandela" && (
              <>
                <NumberField label="Diámetro exterior (mm)" value={outerDiameter} onChange={setOuterDiameter} />
                <NumberField label="Diámetro interior (mm)" value={innerDiameter} onChange={setInnerDiameter} />
              </>
            )}
            <div>
              <label className="mb-2 block font-mono text-xs uppercase tracking-widest text-steel-400">
                Texto (opcional)
              </label>
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={20}
                placeholder="Ej: LASERUY"
                className="w-full rounded-md border border-steel-600 bg-steel-950 px-3 py-2 text-steel-100 outline-none focus:border-laser"
              />
              <p className="mt-1 text-xs text-steel-500">
                Se centra automáticamente y se corta con una tipografía stencil.
              </p>
            </div>

            <button
              onClick={confirmChanges}
              disabled={loading}
              className="w-full rounded-lg border border-laser px-6 py-3 font-medium text-laser transition hover:bg-laser hover:text-white disabled:opacity-50"
            >
              {loading ? "Generando…" : "Confirmar cambios"}
            </button>
            {error && <p className="text-sm text-laser-glow">{error}</p>}
          </div>

          <div>
            <div className="corner-ticks flex aspect-square items-center justify-center rounded-lg border border-steel-700 bg-steel-900 p-6">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview.previewDataUri} alt="Vista previa de la pieza" className="max-h-full max-w-full" />
              ) : (
                <p className="px-6 text-center text-sm text-steel-500">
                  Confirmá los cambios para ver la vista previa
                </p>
              )}
            </div>

            {preview && (
              <div className="mt-6 space-y-6">
                <p className="text-right font-mono text-xs text-steel-400">
                  {preview.widthMm.toFixed(1)} × {preview.heightMm.toFixed(1)} mm
                </p>
                <MaterialThicknessPicker
                  materialId={materialId}
                  thicknessMm={thicknessMm}
                  onChange={(m, t) => {
                    setMaterialId(m);
                    setThicknessMm(t);
                  }}
                />
                <QuantityPicker quantity={quantity} onChange={setQuantity} />

                <div className="rounded-lg border border-steel-700 bg-steel-900 p-5">
                  <p className="font-mono text-xs uppercase tracking-widest text-steel-400">Precio total</p>
                  <p className="mt-1 font-display text-3xl font-bold text-laser">{formatUyu(price)}</p>
                </div>

                <button
                  onClick={handleAddToCart}
                  className="w-full rounded-lg bg-laser px-6 py-3 font-medium text-white transition hover:bg-laser-dim"
                >
                  Agregar al carrito
                </button>
                {added && (
                  <div className="flex items-center justify-between rounded-md border border-steel-700 bg-steel-900 px-4 py-3 text-sm">
                    <span className="text-steel-200">Se agregó al carrito.</span>
                    <button onClick={() => router.push("/carrito")} className="font-medium text-laser hover:underline">
                      Ver carrito →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min = 1
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
}) {
  return (
    <div>
      <label className="mb-2 block font-mono text-xs uppercase tracking-widest text-steel-400">{label}</label>
      <input
        type="number"
        min={min}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        className="w-full rounded-md border border-steel-600 bg-steel-950 px-3 py-2 font-mono text-steel-100 outline-none focus:border-laser"
      />
    </div>
  );
}
