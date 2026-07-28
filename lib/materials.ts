// Catálogo de materiales y precios por mm de corte.
// Estructura pensada para poder agregar más espesores, materiales
// o reglas de descuento por volumen en el futuro sin romper el resto del sistema.

export type MaterialId =
  | "acero"
  | "acero_inoxidable"
  | "aluminio"
  | "laton"
  | "cobre"
  | "cuero"
  | "acrilico"
  | "mdf";

export interface ThicknessOption {
  mm: number;
  // Precio por milímetro lineal de corte, en pesos uruguayos (UYU).
  pricePerMm: number;
}

export interface Material {
  id: MaterialId;
  label: string;
  thicknesses: ThicknessOption[];
}

export const MATERIALS: Material[] = [
  {
    id: "acero",
    label: "Acero",
    thicknesses: [
      { mm: 1, pricePerMm: 2.2 },
      { mm: 2, pricePerMm: 3.1 }
    ]
  },
  {
    id: "acero_inoxidable",
    label: "Acero inoxidable",
    thicknesses: [
      { mm: 1, pricePerMm: 2.8 },
      { mm: 2, pricePerMm: 3.9 }
    ]
  },
  {
    id: "aluminio",
    label: "Aluminio",
    thicknesses: [
      { mm: 1, pricePerMm: 1.9 },
      { mm: 2, pricePerMm: 2.6 }
    ]
  },
  {
    id: "laton",
    label: "Latón",
    thicknesses: [
      { mm: 1, pricePerMm: 2.6 },
      { mm: 2, pricePerMm: 3.6 }
    ]
  },
  {
    id: "cobre",
    label: "Cobre",
    thicknesses: [
      { mm: 1, pricePerMm: 2.7 },
      { mm: 2, pricePerMm: 3.8 }
    ]
  },
  {
    id: "cuero",
    label: "Cuero",
    thicknesses: [
      { mm: 1, pricePerMm: 0.9 },
      { mm: 2, pricePerMm: 1.2 }
    ]
  },
  {
    id: "acrilico",
    label: "Acrílico",
    thicknesses: [
      { mm: 1, pricePerMm: 1.1 },
      { mm: 2, pricePerMm: 1.5 }
    ]
  },
  {
    id: "mdf",
    label: "MDF",
    thicknesses: [
      { mm: 1, pricePerMm: 0.8 },
      { mm: 2, pricePerMm: 1.1 }
    ]
  }
];

export function getMaterial(id: string): Material | undefined {
  return MATERIALS.find((m) => m.id === id);
}

export function getThickness(materialId: string, mm: number): ThicknessOption | undefined {
  return getMaterial(materialId)?.thicknesses.find((t) => t.mm === mm);
}

// Punto único de cálculo de precio. Si en el futuro se agregan descuentos
// por cantidad, la lógica se agrega acá, sin tocar el resto del sistema.
export function calculatePrice(params: {
  totalCutLengthMm: number;
  materialId: string;
  thicknessMm: number;
  quantity: number;
}): number {
  const { totalCutLengthMm, materialId, thicknessMm, quantity } = params;
  const thickness = getThickness(materialId, thicknessMm);
  if (!thickness) throw new Error("Material o espesor inválido");
  if (quantity < 1) throw new Error("La cantidad mínima es 1");

  const pricePerUnit = totalCutLengthMm * thickness.pricePerMm;

  // Hook para futuros descuentos por volumen (no activo en el MVP):
  // const discount = getVolumeDiscount(quantity);
  const discount = 0;

  const total = pricePerUnit * quantity * (1 - discount);
  return Math.round(total);
}

export const MAX_AREA_MM = 1000; // 1000 x 1000 mm
