// @ts-ignore - dxf-parser no trae tipos oficiales completos
import DxfParser from "dxf-parser";
import { polylineLength } from "./matrix";
import type { GeometryResult } from "./svg";

const INSUNITS_TO_MM: Record<number, number> = {
  1: 25.4, // pulgadas
  2: 304.8, // pies
  4: 1, // milímetros
  5: 10, // centímetros
  6: 1000, // metros
  9: 0.0000254, // micropulgadas
  10: 914.4, // yardas
  13: 0.001, // micrones
  14: 100 // decímetros
};

interface Pt {
  x: number;
  y: number;
  bulge?: number;
}

function bulgeArcPoints(p1: Pt, p2: Pt, bulge: number, segments = 16): [number, number][] {
  // Convierte un segmento con "bulge" (arco) de LWPOLYLINE en puntos muestreados.
  const theta = 4 * Math.atan(bulge);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const chord = Math.hypot(dx, dy);
  if (chord === 0 || theta === 0) return [[p2.x, p2.y]];
  const radius = chord / (2 * Math.sin(theta / 2));
  const midX = (p1.x + p2.x) / 2;
  const midY = (p1.y + p2.y) / 2;
  const sign = bulge >= 0 ? 1 : -1;
  const angleBetween = Math.atan2(dy, dx);
  const halfTheta = theta / 2;
  const distToCenter = radius * Math.cos(halfTheta);
  const cx = midX - Math.sin(angleBetween) * distToCenter * sign;
  const cy = midY + Math.cos(angleBetween) * distToCenter * sign;

  const a1 = Math.atan2(p1.y - cy, p1.x - cx);
  const pts: [number, number][] = [];
  for (let i = 1; i <= segments; i++) {
    const a = a1 + (theta * i) / segments;
    pts.push([cx + Math.abs(radius) * Math.cos(a), cy + Math.abs(radius) * Math.sin(a)]);
  }
  return pts;
}

function polylineEntityLength(vertices: Pt[], closed: boolean): { length: number; points: [number, number][] } {
  const allPoints: [number, number][] = [[vertices[0].x, vertices[0].y]];
  let length = 0;
  const seq = closed ? [...vertices, vertices[0]] : vertices;
  for (let i = 0; i < seq.length - 1; i++) {
    const p1 = seq[i];
    const p2 = seq[i + 1];
    if (p1.bulge) {
      const arcPts = bulgeArcPoints(p1, p2, p1.bulge);
      let prev: [number, number] = [p1.x, p1.y];
      for (const pt of arcPts) {
        length += Math.hypot(pt[0] - prev[0], pt[1] - prev[1]);
        allPoints.push(pt);
        prev = pt;
      }
    } else {
      length += Math.hypot(p2.x - p1.x, p2.y - p1.y);
      allPoints.push([p2.x, p2.y]);
    }
  }
  return { length, points: allPoints };
}

export function parseDxfGeometry(dxfText: string): GeometryResult & { previewSvg: string } {
  const parser = new (DxfParser as any)();
  let dxf: any;
  try {
    dxf = parser.parseSync(dxfText);
  } catch (e) {
    throw new Error("El archivo DXF no pudo ser interpretado.");
  }
  if (!dxf || !Array.isArray(dxf.entities) || dxf.entities.length === 0) {
    throw new Error("El archivo DXF no contiene geometría interpretable.");
  }

  const insunits = dxf.header?.["$INSUNITS"];
  let scale = 1;
  let unitsAssumed = false;
  if (insunits && INSUNITS_TO_MM[insunits]) {
    scale = INSUNITS_TO_MM[insunits];
  } else {
    scale = 1; // se asume que las coordenadas ya están en milímetros
    unitsAssumed = true;
  }

  let totalLength = 0;
  let pieceCount = 0;
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  const svgPaths: string[] = [];

  const track = (x: number, y: number) => {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  };

  for (const entity of dxf.entities) {
    try {
      switch (entity.type) {
        case "LINE": {
          const [p1, p2] = entity.vertices;
          totalLength += Math.hypot(p2.x - p1.x, p2.y - p1.y);
          track(p1.x, p1.y);
          track(p2.x, p2.y);
          svgPaths.push(`M ${p1.x},${-p1.y} L ${p2.x},${-p2.y}`);
          pieceCount++;
          break;
        }
        case "LWPOLYLINE":
        case "POLYLINE": {
          if (!entity.vertices || entity.vertices.length < 2) break;
          const { length, points } = polylineEntityLength(entity.vertices, !!entity.shape);
          totalLength += length;
          points.forEach(([x, y]) => track(x, y));
          svgPaths.push(
            `M ${points.map(([x, y]) => `${x},${-y}`).join(" L ")}`
          );
          pieceCount++;
          break;
        }
        case "CIRCLE": {
          const r = entity.radius;
          totalLength += 2 * Math.PI * r;
          track(entity.center.x - r, entity.center.y - r);
          track(entity.center.x + r, entity.center.y + r);
          svgPaths.push(
            `M ${entity.center.x + r},${-entity.center.y} A ${r},${r} 0 1 0 ${entity.center.x - r},${-entity.center.y} A ${r},${r} 0 1 0 ${entity.center.x + r},${-entity.center.y} Z`
          );
          pieceCount++;
          break;
        }
        case "ARC": {
          const r = entity.radius;
          const angleLen = Math.abs(entity.angleLength ?? entity.endAngle - entity.startAngle);
          totalLength += r * angleLen;
          const steps = 24;
          const pts: [number, number][] = [];
          for (let i = 0; i <= steps; i++) {
            const a = entity.startAngle + (angleLen * i) / steps;
            const x = entity.center.x + r * Math.cos(a);
            const y = entity.center.y + r * Math.sin(a);
            pts.push([x, y]);
            track(x, y);
          }
          svgPaths.push(`M ${pts.map(([x, y]) => `${x},${-y}`).join(" L ")}`);
          pieceCount++;
          break;
        }
        case "ELLIPSE": {
          const { center, majorAxisEndPoint, axisRatio } = entity;
          const startAngle = entity.startAngle ?? 0;
          const endAngle = entity.endAngle ?? Math.PI * 2;
          const majorR = Math.hypot(majorAxisEndPoint.x, majorAxisEndPoint.y);
          const minorR = majorR * axisRatio;
          const rot = Math.atan2(majorAxisEndPoint.y, majorAxisEndPoint.x);
          const steps = 48;
          const pts: [number, number][] = [];
          let span = endAngle - startAngle;
          if (span <= 0) span += Math.PI * 2;
          for (let i = 0; i <= steps; i++) {
            const a = startAngle + (span * i) / steps;
            const ex = majorR * Math.cos(a);
            const ey = minorR * Math.sin(a);
            const x = center.x + ex * Math.cos(rot) - ey * Math.sin(rot);
            const y = center.y + ex * Math.sin(rot) + ey * Math.cos(rot);
            pts.push([x, y]);
            track(x, y);
          }
          totalLength += polylineLength(pts);
          svgPaths.push(`M ${pts.map(([x, y]) => `${x},${-y}`).join(" L ")}`);
          pieceCount++;
          break;
        }
        case "SPLINE": {
          const pts2d: Pt[] = (entity.fitPoints?.length ? entity.fitPoints : entity.controlPoints) || [];
          if (pts2d.length < 2) break;
          const pts: [number, number][] = pts2d.map((p: Pt) => [p.x, p.y]);
          totalLength += polylineLength(pts);
          pts.forEach(([x, y]) => track(x, y));
          svgPaths.push(`M ${pts.map(([x, y]) => `${x},${-y}`).join(" L ")}`);
          pieceCount++;
          break;
        }
        default:
          break; // TEXT, DIMENSION, INSERT, POINT, etc. no son geometría de corte en el MVP
      }
    } catch {
      // Entidad puntual no interpretable: se ignora
    }
  }

  if (pieceCount === 0 || !isFinite(minX)) {
    throw new Error("El archivo DXF no contiene geometría de corte interpretable (líneas, polilíneas, círculos, arcos).");
  }

  const widthMm = (maxX - minX) * scale;
  const heightMm = (maxY - minY) * scale;

  const pad = 4;
  const vbW = maxX - minX + pad * 2;
  const vbH = maxY - minY + pad * 2;
  const previewSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX - pad} ${-maxY - pad} ${vbW} ${vbH}">${svgPaths
    .map((d) => `<path d="${d}" fill="none" stroke="#FF4A1C" stroke-width="${Math.max(vbW, vbH) / 250}" stroke-linecap="round" stroke-linejoin="round"/>`)
    .join("")}</svg>`;

  return {
    totalCutLengthMm: totalLength * scale,
    widthMm,
    heightMm,
    unitsAssumed,
    pieceCount,
    previewSvg
  };
}
