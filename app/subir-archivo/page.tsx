"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { nanoid } from "nanoid";
import { MaterialThicknessPicker } from "@/components/MaterialThicknessPicker";
import { QuantityPicker } from "@/components/QuantityPicker";
import { calculatePrice } from "@/lib/materials";
import { formatUyu } from "@/lib/format";
import { useCart } from "@/lib/cart-store";

interface UploadResult {
  totalCutLengthMm: number;
  widthMm: number;
  heightMm: number;
  unitsAssumed: boolean;
  pieceCount: number;
  previewDataUri: string;
  fileName: string;
  mime: string;
  contentBase64: string;
}

export default function SubirArchivoPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [materialId, setMaterialId] = useState("acero");
  const [thicknessMm, setThicknessMm] = useState(1);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const addItem = useCart((s) => s.addItem);

  async function handleFile(file: File) {
    setError(null);
    setResult(null);
    setAdded(false);
    setLoading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/quote/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!data.ok) {
        setError(data.error || "No se pudo procesar el archivo.");
      } else {
        setResult(data);
      }
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  }

  const price = result
    ? calculatePrice({ totalCutLengthMm: result.totalCutLengthMm, materialId, thicknessMm, quantity })
    : 0;

  function handleAddToCart() {
    if (!result) return;
    addItem({
      id: nanoid(10),
      kind: "upload",
      label: `Archivo: ${result.fileName}`,
      materialId,
      materialLabel: materialId,
      thicknessMm,
      quantity,
      unitPrice: Math.round(price / quantity),
      totalPrice: price,
      cutLengthMm: result.totalCutLengthMm,
      widthMm: result.widthMm,
      heightMm: result.heightMm,
      previewDataUri: result.previewDataUri,
      sourceFile: { filename: result.fileName, mime: result.mime, contentBase64: result.contentBase64 }
    });
    setAdded(true);
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-12">
      <p className="font-mono text-xs uppercase tracking-widest text-laser">Subir un archivo</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-steel-100 sm:text-4xl">
        Subí tu SVG o DXF y obtené el precio al instante
      </h1>
      <p className="mt-2 max-w-xl text-steel-300">
        Aceptamos SVG y DXF, hasta 1000 × 1000 mm. La pieza se fabrica exactamente en las
        dimensiones en las que fue diseñada.
      </p>

      {!result && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files?.[0];
            if (file) handleFile(file);
          }}
          onClick={() => inputRef.current?.click()}
          className={`mt-8 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-16 text-center transition ${
            dragOver ? "border-laser bg-laser/5" : "border-steel-600 hover:border-steel-400"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".svg,.dxf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
          <p className="font-display text-lg font-semibold text-steel-100">
            {loading ? "Procesando archivo…" : "Arrastrá tu archivo acá o hacé clic para elegirlo"}
          </p>
          <p className="mt-1 font-mono text-xs text-steel-400">.SVG · .DXF · máx. 8MB</p>
        </div>
      )}

      {error && (
        <div className="mt-6 rounded-md border border-laser/50 bg-laser/10 px-4 py-3 text-sm text-laser-glow">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-8 grid gap-8 sm:grid-cols-2">
          <div>
            <div className="corner-ticks flex aspect-square items-center justify-center rounded-lg border border-steel-700 bg-steel-900 p-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={result.previewDataUri} alt="Vista previa de la pieza" className="max-h-full max-w-full" />
            </div>
            <div className="mt-3 flex justify-between font-mono text-xs text-steel-400">
              <span>
                {result.widthMm.toFixed(1)} × {result.heightMm.toFixed(1)} mm
              </span>
              <span>{result.pieceCount} elemento(s) de corte</span>
            </div>
            {result.unitsAssumed && (
              <p className="mt-2 text-xs text-steel-400">
                No se detectaron unidades explícitas en el archivo: se asumió que las coordenadas
                están en milímetros.
              </p>
            )}
            <button
              onClick={() => {
                setResult(null);
                setAdded(false);
              }}
              className="mt-3 text-sm text-steel-400 underline hover:text-steel-200"
            >
              Subir otro archivo
            </button>
          </div>

          <div className="space-y-6">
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
        </div>
      )}
    </div>
  );
}
