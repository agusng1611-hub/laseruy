import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, { params }: { params: { fileId: string } }) {
  const db = await getDb();
  const res = await db.execute({ sql: `SELECT * FROM files WHERE id = ?`, args: [params.fileId] });
  const file = res.rows[0];
  if (!file) {
    return NextResponse.json({ ok: false, error: "Archivo no encontrado." }, { status: 404 });
  }
  const buffer = Buffer.from(file.content_base64 as string, "base64");
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": file.mime as string,
      "Content-Disposition": `attachment; filename="${file.filename}"`
    }
  });
}
