// @ts-ignore - dxf-writer no trae tipos oficiales
import Drawing from "dxf-writer";
import { svgPathProperties } from "svg-path-properties";

// Divide un "d" de SVG con múltiples subcaminos (uno por cada "M") en subcaminos independientes.
// Esto es necesario porque el texto convertido a geometría genera una letra/contorno por subcamino,
// y no deben quedar unidos por líneas rectas al exportarlos como polilíneas DXF.
function splitSubpaths(d: string): string[] {
  const matches = d.match(/M[^M]*/g);
  return matches ? matches.map((s) => s.trim()) : [d];
}

function sampleSubpath(d: string): { points: [number, number][]; closed: boolean } {
  const props = new svgPathProperties(d);
  const total = props.getTotalLength();
  const closed = /Z\s*$/i.test(d.trim());
  const steps = Math.min(300, Math.max(12, Math.ceil(total / 0.4)));
  const points: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const p = props.getPointAtLength((total * i) / steps);
    points.push([Number(p.x.toFixed(3)), Number(p.y.toFixed(3))]);
  }
  return { points, closed };
}

// Genera un DXF 2D estándar (milímetros) a partir de una lista de "d" de SVG (una pieza puede
// tener varios subcaminos: contorno exterior, agujeros, texto convertido a geometría, etc).
export function pathsToDxf(pathsD: string[]): string {
  const drawing = new Drawing();
  drawing.setUnits("Millimeters");
  drawing.addLayer("CORTE", Drawing.ACI.RED, "CONTINUOUS");
  drawing.setActiveLayer("CORTE");

  for (const d of pathsD) {
    const subpaths = splitSubpaths(d);
    for (const sub of subpaths) {
      const { points, closed } = sampleSubpath(sub);
      if (points.length >= 2) {
        drawing.drawPolyline(points, closed);
      }
    }
  }

  return drawing.toDxfString();
}
