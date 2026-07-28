import { NextRequest, NextResponse } from "next/server";
import { parseSvgGeometry } from "@/lib/geometry/svg";
import { parseDxfGeometry } from "@/lib/geometry/dxf";
import { MAX_AREA_MM } from "@/lib/materials";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8MB

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ ok: false, error: "No se recibió ningún archivo." }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ ok: false, error: "El archivo es demasiado grande (máximo 8MB)." }, { status: 400 });
    }

    const name = file.name.toLowerCase();
    const isSvg = name.endsWith(".svg");
    const isDxf = name.endsWith(".dxf");
    if (!isSvg && !isDxf) {
      return NextResponse.json({ ok: false, error: "Solo se aceptan archivos SVG o DXF." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const text = buffer.toString("utf-8");
    const contentBase64 = buffer.toString("base64");

    let result;
    let previewDataUri: string;

    if (isSvg) {
      result = parseSvgGeometry(text);
      previewDataUri = `data:image/svg+xml;base64,${contentBase64}`;
    } else {
      const dxfResult = parseDxfGeometry(text);
      result = dxfResult;
      const svgBase64 = Buffer.from(dxfResult.previewSvg, "utf-8").toString("base64");
      previewDataUri = `data:image/svg+xml;base64,${svgBase64}`;
    }

    if (result.widthMm > MAX_AREA_MM || result.heightMm > MAX_AREA_MM) {
      return NextResponse.json(
        {
          ok: false,
          error: `La pieza mide ${result.widthMm.toFixed(0)} x ${result.heightMm.toFixed(0)} mm y excede el área máxima de corte (${MAX_AREA_MM}x${MAX_AREA_MM} mm).`
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      totalCutLengthMm: result.totalCutLengthMm,
      widthMm: result.widthMm,
      heightMm: result.heightMm,
      unitsAssumed: result.unitsAssumed,
      pieceCount: result.pieceCount,
      previewDataUri,
      fileName: file.name,
      mime: isSvg ? "image/svg+xml" : "application/dxf",
      contentBase64
    });
  } catch (e: any) {
    return NextResponse.json(
      { ok: false, error: e?.message || "No se pudo interpretar el archivo." },
      { status: 400 }
    );
  }
}
