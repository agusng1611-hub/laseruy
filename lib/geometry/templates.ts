import fs from "fs";
import path from "path";
import opentype from "opentype.js";
import { svgPathProperties } from "svg-path-properties";
import { MAX_AREA_MM } from "../materials";

export type TemplateShape = "rectangulo" | "circulo" | "arandela";

export interface TemplateInput {
  shape: TemplateShape;
  // rectángulo
  width?: number;
  height?: number;
  cornerRadius?: number;
  // círculo
  diameter?: number;
  // arandela
  outerDiameter?: number;
  innerDiameter?: number;
  // texto opcional (aplica a las 3 formas)
  text?: string;
}

export interface TemplateResult {
  pathsD: string[]; // uno o más subcaminos (forma + texto)
  totalCutLengthMm: number;
  widthMm: number;
  heightMm: number;
  previewSvg: string;
}

// Serializa los comandos de opentype.js a un "d" de SVG manualmente.
// (Se evita Path.toPathData(): en algunas fuentes produce NaN por un bug de redondeo interno.)
function commandsToPathD(commands: opentype.PathCommand[]): string {
  const n = (v: number) => (Object.is(v, -0) ? 0 : Math.round(v * 100) / 100);
  let d = "";
  for (const c of commands) {
    switch (c.type) {
      case "M":
        d += `M${n(c.x)} ${n(c.y)}`;
        break;
      case "L":
        d += `L${n(c.x)} ${n(c.y)}`;
        break;
      case "C":
        d += `C${n(c.x1)} ${n(c.y1)} ${n(c.x2)} ${n(c.y2)} ${n(c.x)} ${n(c.y)}`;
        break;
      case "Q":
        d += `Q${n(c.x1)} ${n(c.y1)} ${n(c.x)} ${n(c.y)}`;
        break;
      case "Z":
        d += "Z";
        break;
    }
  }
  return d;
}

let cachedFont: opentype.Font | null = null;
function getStencilFont(): opentype.Font {
  if (cachedFont) return cachedFont;
  const fontPath = path.join(process.cwd(), "assets", "fonts", "AllertaStencil-Regular.ttf");
  const buf = fs.readFileSync(fontPath);
  const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  cachedFont = opentype.parse(arrayBuffer);
  return cachedFont;
}

function lengthOfPathD(d: string): number {
  try {
    const props = new svgPathProperties(d);
    return props.getTotalLength();
  } catch {
    return 0;
  }
}

// Genera el "d" de un texto centrado dentro de un ancho/alto disponible,
// usando una tipografía stencil (sin islas sueltas) convertida a geometría vectorial.
function textToPathD(text: string, boxWidth: number, boxHeight: number): { d: string; length: number } {
  const font = getStencilFont();
  const trial = font.getPath(text, 0, 0, 100);
  const bbox = trial.getBoundingBox();
  const trialWidth = bbox.x2 - bbox.x1 || 1;
  const trialHeight = bbox.y2 - bbox.y1 || 1;

  // Se ajusta el tamaño para que el texto ocupe como máximo el 70% del espacio disponible.
  const maxTextWidth = boxWidth * 0.7;
  const maxTextHeight = boxHeight * 0.7;
  const fontSize = Math.max(4, Math.min((maxTextWidth / trialWidth) * 100, (maxTextHeight / trialHeight) * 100));

  const finalPath = font.getPath(text, 0, 0, fontSize);
  const finalBox = finalPath.getBoundingBox();
  const w = finalBox.x2 - finalBox.x1;
  const h = finalBox.y2 - finalBox.y1;
  const offsetX = -finalBox.x1 - w / 2;
  const offsetY = -finalBox.y1 - h / 2;

  const centeredPath = font.getPath(text, offsetX, offsetY, fontSize);
  const d = commandsToPathD(centeredPath.commands);
  return { d, length: lengthOfPathD(d) };
}

function validateArea(w: number, h: number) {
  if (w <= 0 || h <= 0) throw new Error("Las medidas deben ser mayores a 0.");
  if (w > MAX_AREA_MM || h > MAX_AREA_MM) {
    throw new Error(`La pieza excede el área máxima de corte (${MAX_AREA_MM}x${MAX_AREA_MM} mm).`);
  }
}

function buildPreview(pathsD: string[], w: number, h: number, pad = 4): string {
  const paths = pathsD
    .map(
      (d) =>
        `<path d="${d}" fill="none" stroke="#FF4A1C" stroke-width="${Math.max(w, h) / 200}" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-w / 2 - pad} ${-h / 2 - pad} ${w + pad * 2} ${h + pad * 2}">${paths}</svg>`;
}

export function generateTemplate(input: TemplateInput): TemplateResult {
  const pathsD: string[] = [];
  let widthMm = 0;
  let heightMm = 0;

  if (input.shape === "rectangulo") {
    const w = Number(input.width);
    const h = Number(input.height);
    let r = Number(input.cornerRadius) || 0;
    validateArea(w, h);
    const maxR = Math.min(w, h) / 2;
    if (r < 0) throw new Error("El radio de esquina no puede ser negativo.");
    if (r > maxR) r = maxR; // se ajusta automáticamente a un valor geométricamente válido
    const x = -w / 2;
    const y = -h / 2;
    const d =
      r > 0
        ? `M ${x + r},${y} H ${x + w - r} A ${r},${r} 0 0 1 ${x + w},${y + r} V ${y + h - r} A ${r},${r} 0 0 1 ${x + w - r},${y + h} H ${x + r} A ${r},${r} 0 0 1 ${x},${y + h - r} V ${y + r} A ${r},${r} 0 0 1 ${x + r},${y} Z`
        : `M ${x},${y} H ${x + w} V ${y + h} H ${x} Z`;
    pathsD.push(d);
    widthMm = w;
    heightMm = h;
  } else if (input.shape === "circulo") {
    const dia = Number(input.diameter);
    if (!dia || dia <= 0) throw new Error("El diámetro debe ser mayor a 0.");
    validateArea(dia, dia);
    const r = dia / 2;
    pathsD.push(`M ${r},0 A ${r},${r} 0 1 0 ${-r},0 A ${r},${r} 0 1 0 ${r},0 Z`);
    widthMm = dia;
    heightMm = dia;
  } else if (input.shape === "arandela") {
    const outer = Number(input.outerDiameter);
    const inner = Number(input.innerDiameter);
    if (!outer || outer <= 0 || !inner || inner <= 0) {
      throw new Error("Los diámetros deben ser mayores a 0.");
    }
    if (inner >= outer) {
      throw new Error("El diámetro interior debe ser menor al diámetro exterior.");
    }
    validateArea(outer, outer);
    const rOut = outer / 2;
    const rIn = inner / 2;
    pathsD.push(`M ${rOut},0 A ${rOut},${rOut} 0 1 0 ${-rOut},0 A ${rOut},${rOut} 0 1 0 ${rOut},0 Z`);
    pathsD.push(`M ${rIn},0 A ${rIn},${rIn} 0 1 0 ${-rIn},0 A ${rIn},${rIn} 0 1 0 ${rIn},0 Z`);
    widthMm = outer;
    heightMm = outer;
  } else {
    throw new Error("Forma de plantilla no soportada.");
  }

  if (input.text && input.text.trim().length > 0) {
    // Para la arandela, el texto se ajusta al espacio del diámetro interior; para el resto, a la caja completa.
    const availW = input.shape === "arandela" ? Number(input.innerDiameter) * 0.9 : widthMm;
    const availH = input.shape === "arandela" ? Number(input.innerDiameter) * 0.9 : heightMm;
    const { d } = textToPathD(input.text.trim(), availW, availH);
    pathsD.push(d);
  }

  const totalCutLengthMm = pathsD.reduce((sum, d) => sum + lengthOfPathD(d), 0);
  const previewSvg = buildPreview(pathsD, widthMm, heightMm);

  return { pathsD, totalCutLengthMm, widthMm, heightMm, previewSvg };
}
