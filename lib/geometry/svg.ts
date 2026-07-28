import { XMLParser } from "fast-xml-parser";
import { svgPathProperties } from "svg-path-properties";
import { Mat, IDENTITY, multiply, parseTransform, applyToPoint, polylineLength } from "./matrix";

export interface GeometryResult {
  totalCutLengthMm: number;
  widthMm: number;
  heightMm: number;
  unitsAssumed: boolean;
  pieceCount: number;
}

const UNIT_TO_MM: Record<string, number> = {
  mm: 1,
  cm: 10,
  in: 25.4,
  pt: 25.4 / 72,
  pc: 25.4 / 6,
  px: 25.4 / 96
};

function parseLength(raw?: string): { value: number; unit: string } | null {
  if (!raw) return null;
  const m = /^\s*([\d.+-eE]+)\s*([a-zA-Z%]*)\s*$/.exec(raw);
  if (!m) return null;
  const value = parseFloat(m[1]);
  if (Number.isNaN(value)) return null;
  const unit = (m[2] || "px").toLowerCase();
  if (unit === "%") return null;
  return { value, unit };
}

// Convierte cada forma básica de SVG a un "d" de <path> equivalente,
// para poder medir longitud de corte con una única rutina (svg-path-properties).
function shapeToPathD(tag: string, attrs: Record<string, any>): string | null {
  const num = (v: any, def = 0) => (v === undefined || v === null || v === "" ? def : parseFloat(v));

  switch (tag) {
    case "path":
      return attrs.d || null;
    case "rect": {
      const x = num(attrs.x);
      const y = num(attrs.y);
      const w = num(attrs.width);
      const h = num(attrs.height);
      if (w <= 0 || h <= 0) return null;
      let rx = attrs.rx !== undefined ? num(attrs.rx) : attrs.ry !== undefined ? num(attrs.ry) : 0;
      let ry = attrs.ry !== undefined ? num(attrs.ry) : rx;
      rx = Math.min(rx, w / 2);
      ry = Math.min(ry, h / 2);
      if (rx <= 0 || ry <= 0) {
        return `M ${x},${y} H ${x + w} V ${y + h} H ${x} Z`;
      }
      return `M ${x + rx},${y} H ${x + w - rx} A ${rx},${ry} 0 0 1 ${x + w},${y + ry} V ${y + h - ry} A ${rx},${ry} 0 0 1 ${x + w - rx},${y + h} H ${x + rx} A ${rx},${ry} 0 0 1 ${x},${y + h - ry} V ${y + ry} A ${rx},${ry} 0 0 1 ${x + rx},${y} Z`;
    }
    case "circle": {
      const cx = num(attrs.cx);
      const cy = num(attrs.cy);
      const r = num(attrs.r);
      if (r <= 0) return null;
      return `M ${cx + r},${cy} A ${r},${r} 0 1 0 ${cx - r},${cy} A ${r},${r} 0 1 0 ${cx + r},${cy} Z`;
    }
    case "ellipse": {
      const cx = num(attrs.cx);
      const cy = num(attrs.cy);
      const rx = num(attrs.rx);
      const ry = num(attrs.ry);
      if (rx <= 0 || ry <= 0) return null;
      return `M ${cx + rx},${cy} A ${rx},${ry} 0 1 0 ${cx - rx},${cy} A ${rx},${ry} 0 1 0 ${cx + rx},${cy} Z`;
    }
    case "line":
      return `M ${num(attrs.x1)},${num(attrs.y1)} L ${num(attrs.x2)},${num(attrs.y2)}`;
    case "polyline":
    case "polygon": {
      const pts = String(attrs.points || "")
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      if (pts.length < 4) return null;
      let d = `M ${pts[0]},${pts[1]}`;
      for (let i = 2; i < pts.length - 1; i += 2) {
        d += ` L ${pts[i]},${pts[i + 1]}`;
      }
      if (tag === "polygon") d += " Z";
      return d;
    }
    default:
      return null;
  }
}

const CUTTABLE_TAGS = new Set(["path", "rect", "circle", "ellipse", "line", "polyline", "polygon"]);
const CONTAINER_TAGS = new Set(["svg", "g", "a"]);

export function parseSvgGeometry(svgText: string): GeometryResult {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "",
    preserveOrder: true,
    parseAttributeValue: false
  });

  let doc: any;
  try {
    doc = parser.parse(svgText);
  } catch (e) {
    throw new Error("El archivo SVG no pudo ser interpretado.");
  }

  // Encontrar el nodo raíz <svg>
  const findTag = (nodes: any[], tag: string): any =>
    nodes.find((n) => Object.prototype.hasOwnProperty.call(n, tag));

  const svgNode = findTag(doc, "svg");
  if (!svgNode) throw new Error("El archivo no contiene un elemento <svg> válido.");
  const svgAttrs = svgNode[":@"] || {};

  const widthLen = parseLength(svgAttrs.width);
  const heightLen = parseLength(svgAttrs.height);
  const viewBox = (svgAttrs.viewBox || "")
    .trim()
    .split(/[\s,]+/)
    .map(Number)
    .filter((n: number) => !Number.isNaN(n));

  let scale = 1; // mm por unidad de usuario
  let unitsAssumed = false;
  let vbWidth: number, vbHeight: number;

  if (viewBox.length === 4) {
    vbWidth = viewBox[2];
    vbHeight = viewBox[3];
  } else if (widthLen && heightLen) {
    vbWidth = widthLen.value;
    vbHeight = heightLen.value;
  } else {
    throw new Error("No se pudo determinar el tamaño del SVG (falta width/height o viewBox).");
  }

  const widthHasExplicitPhysicalUnit =
    widthLen && ["mm", "cm", "in", "pt", "pc"].includes(widthLen.unit);

  if (widthHasExplicitPhysicalUnit && heightLen) {
    const widthMmAbs = widthLen!.value * UNIT_TO_MM[widthLen!.unit];
    scale = widthMmAbs / vbWidth;
  } else if (viewBox.length === 4) {
    // Sin unidades físicas explícitas: se asume que 1 unidad de usuario = 1 mm,
    // convención habitual en archivos exportados desde software CAD/láser.
    scale = 1;
    unitsAssumed = true;
  } else if (widthLen) {
    // Sin viewBox: usar la unidad declarada (o px por defecto)
    scale = UNIT_TO_MM[widthLen.unit] ?? UNIT_TO_MM.px;
    unitsAssumed = widthLen.unit === "px" || !widthLen.unit;
  } else {
    scale = UNIT_TO_MM.px;
    unitsAssumed = true;
  }

  let totalLengthUser = 0;
  let pieceCount = 0;
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;

  function walk(nodes: any[], parentMatrix: Mat) {
    for (const node of nodes) {
      const tagName = Object.keys(node).find((k) => k !== ":@");
      if (!tagName) continue;
      const attrs = node[":@"] || {};
      const ownMatrix = parseTransform(attrs.transform);
      const matrix = multiply(parentMatrix, ownMatrix);
      const children = node[tagName];

      if (CUTTABLE_TAGS.has(tagName)) {
        const d = shapeToPathD(tagName, attrs);
        if (d) {
          try {
            const props = new svgPathProperties(d);
            const total = props.getTotalLength();
            if (total > 0) {
              const steps = Math.min(2000, Math.max(40, Math.ceil(total / 0.5)));
              const pts: [number, number][] = [];
              for (let i = 0; i <= steps; i++) {
                const p = props.getPointAtLength((total * i) / steps);
                const [tx, ty] = applyToPoint(matrix, p.x, p.y);
                pts.push([tx, ty]);
                minX = Math.min(minX, tx);
                minY = Math.min(minY, ty);
                maxX = Math.max(maxX, tx);
                maxY = Math.max(maxY, ty);
              }
              totalLengthUser += polylineLength(pts);
              pieceCount += 1;
            }
          } catch {
            // Geometría no interpretable: se ignora ese elemento puntual
          }
        }
      } else if (CONTAINER_TAGS.has(tagName) && Array.isArray(children)) {
        walk(children, matrix);
      }
    }
  }

  const rootChildren = svgNode.svg;
  walk(rootChildren, IDENTITY);

  if (pieceCount === 0) {
    throw new Error("No se encontró geometría de corte interpretable en el SVG.");
  }

  const widthMm = (maxX - minX) * scale;
  const heightMm = (maxY - minY) * scale;

  return {
    totalCutLengthMm: totalLengthUser * scale,
    widthMm,
    heightMm,
    unitsAssumed,
    pieceCount
  };
}
