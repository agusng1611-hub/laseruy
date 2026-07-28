import { NextRequest, NextResponse } from "next/server";
import { createOrder, OrderItemInput } from "@/lib/orders";
import { readSession } from "@/lib/auth";
import { getMaterial, getThickness, calculatePrice, MAX_AREA_MM } from "@/lib/materials";

export const runtime = "nodejs";

interface CheckoutItem {
  kind: "upload" | "template";
  label: string;
  materialId: string;
  thicknessMm: number;
  quantity: number;
  cutLengthMm: number;
  widthMm: number;
  heightMm: number;
  templateJson?: Record<string, unknown>;
  sourceFile?: { filename: string; mime: string; contentBase64: string } | null;
  dxfFile?: { filename: string; contentBase64: string } | null;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { customerName, customerEmail, items } = body as {
      customerName: string;
      customerEmail: string;
      items: CheckoutItem[];
    };

    if (!customerName?.trim() || !customerEmail?.trim()) {
      return NextResponse.json({ ok: false, error: "Nombre y email son obligatorios." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return NextResponse.json({ ok: false, error: "El email no es válido." }, { status: 400 });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ ok: false, error: "El carrito está vacío." }, { status: 400 });
    }

    // El precio se recalcula en el servidor por seguridad (nunca se confía en el precio enviado por el cliente).
    const orderItems: OrderItemInput[] = items.map((item) => {
      const material = getMaterial(item.materialId);
      const thickness = getThickness(item.materialId, item.thicknessMm);
      if (!material || !thickness) throw new Error(`Material o espesor inválido para "${item.label}".`);
      if (item.quantity < 1) throw new Error(`Cantidad inválida para "${item.label}".`);
      if (item.widthMm > MAX_AREA_MM || item.heightMm > MAX_AREA_MM) {
        throw new Error(`"${item.label}" excede el área máxima de corte.`);
      }

      const totalPrice = calculatePrice({
        totalCutLengthMm: item.cutLengthMm,
        materialId: item.materialId,
        thicknessMm: item.thicknessMm,
        quantity: item.quantity
      });
      const unitPrice = Math.round(totalPrice / item.quantity);

      const files = [];
      if (item.sourceFile) {
        files.push({
          kind: "source" as const,
          filename: item.sourceFile.filename,
          mime: item.sourceFile.mime,
          contentBase64: item.sourceFile.contentBase64
        });
      }
      if (item.dxfFile) {
        files.push({
          kind: "dxf" as const,
          filename: item.dxfFile.filename,
          mime: "application/dxf",
          contentBase64: item.dxfFile.contentBase64
        });
      }

      return {
        kind: item.kind,
        label: item.label,
        materialId: item.materialId,
        thicknessMm: item.thicknessMm,
        quantity: item.quantity,
        unitPrice,
        totalPrice,
        cutLengthMm: item.cutLengthMm,
        widthMm: item.widthMm,
        heightMm: item.heightMm,
        templateJson: item.templateJson,
        files
      };
    });

    const session = await readSession();
    const orderId = await createOrder({
      userId: session?.userId ?? null,
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim(),
      items: orderItems
    });

    return NextResponse.json({ ok: true, orderId });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || "No se pudo confirmar el pedido." }, { status: 400 });
  }
}
