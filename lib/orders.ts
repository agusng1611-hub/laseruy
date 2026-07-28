import { nanoid } from "nanoid";
import { getDb } from "./db";
import type { InArgs } from "@libsql/client";

export interface OrderItemFileInput {
  kind: "source" | "dxf";
  filename: string;
  mime: string;
  contentBase64: string;
}

export interface OrderItemInput {
  kind: "upload" | "template";
  label: string;
  materialId: string;
  thicknessMm: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  cutLengthMm: number;
  widthMm: number;
  heightMm: number;
  templateJson?: Record<string, unknown>;
  files: OrderItemFileInput[];
}

export interface CreateOrderInput {
  userId?: string | null;
  customerName: string;
  customerEmail: string;
  items: OrderItemInput[];
}

export async function createOrder(input: CreateOrderInput): Promise<string> {
  const db = await getDb();
  const orderId = nanoid(12);
  const totalPrice = input.items.reduce((sum, i) => sum + i.totalPrice, 0);

  const statements: { sql: string; args: InArgs }[] = [
    {
      sql: `INSERT INTO orders (id, user_id, customer_name, customer_email, total_price) VALUES (?, ?, ?, ?, ?)`,
      args: [orderId, input.userId ?? null, input.customerName, input.customerEmail, totalPrice]
    }
  ];

  for (const item of input.items) {
    const itemId = nanoid(12);
    statements.push({
      sql: `INSERT INTO order_items
        (id, order_id, kind, label, material_id, thickness_mm, quantity, unit_price, total_price, cut_length_mm, width_mm, height_mm, template_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        itemId,
        orderId,
        item.kind,
        item.label,
        item.materialId,
        item.thicknessMm,
        item.quantity,
        item.unitPrice,
        item.totalPrice,
        item.cutLengthMm,
        item.widthMm,
        item.heightMm,
        item.templateJson ? JSON.stringify(item.templateJson) : null
      ]
    });
    for (const file of item.files) {
      statements.push({
        sql: `INSERT INTO files (id, order_item_id, kind, filename, mime, content_base64) VALUES (?, ?, ?, ?, ?, ?)`,
        args: [nanoid(12), itemId, file.kind, file.filename, file.mime, file.contentBase64]
      });
    }
  }

  // batch() ejecuta todas las sentencias en una única transacción atómica.
  await db.batch(statements, "write");

  return orderId;
}

export async function getOrder(orderId: string) {
  const db = await getDb();
  const orderRes = await db.execute({ sql: `SELECT * FROM orders WHERE id = ?`, args: [orderId] });
  const order = orderRes.rows[0];
  if (!order) return null;

  const itemsRes = await db.execute({ sql: `SELECT * FROM order_items WHERE order_id = ?`, args: [orderId] });

  const itemsWithFiles = [];
  for (const item of itemsRes.rows) {
    const filesRes = await db.execute({
      sql: `SELECT id, kind, filename, mime FROM files WHERE order_item_id = ?`,
      args: [item.id as string]
    });
    itemsWithFiles.push({ ...item, files: filesRes.rows });
  }

  return { ...order, items: itemsWithFiles };
}
