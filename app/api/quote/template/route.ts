import { NextRequest, NextResponse } from "next/server";
import { generateTemplate, TemplateInput } from "@/lib/geometry/templates";
import { pathsToDxf } from "@/lib/geometry/dxf-writer";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as TemplateInput;
    if (!body.shape) {
      return NextResponse.json({ ok: false, error: "Falta especificar la forma." }, { status: 400 });
    }

    const result = generateTemplate(body);
    const dxf = pathsToDxf(result.pathsD);
    const dxfBase64 = Buffer.from(dxf, "utf-8").toString("base64");
    const previewDataUri = `data:image/svg+xml;base64,${Buffer.from(result.previewSvg, "utf-8").toString("base64")}`;

    return NextResponse.json({
      ok: true,
      totalCutLengthMm: result.totalCutLengthMm,
      widthMm: result.widthMm,
      heightMm: result.heightMm,
      previewDataUri,
      dxfBase64,
      dxfFileName: `laseruy-${body.shape}-${Date.now()}.dxf`
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || "No se pudo generar la pieza." }, { status: 400 });
  }
}
