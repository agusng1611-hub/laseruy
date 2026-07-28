// Matriz afín 2D simple: [a c e; b d f; 0 0 1]
export type Mat = [number, number, number, number, number, number];

export const IDENTITY: Mat = [1, 0, 0, 1, 0, 0];

export function multiply(m1: Mat, m2: Mat): Mat {
  const [a1, b1, c1, d1, e1, f1] = m1;
  const [a2, b2, c2, d2, e2, f2] = m2;
  return [
    a1 * a2 + c1 * b2,
    b1 * a2 + d1 * b2,
    a1 * c2 + c1 * d2,
    b1 * c2 + d1 * d2,
    a1 * e2 + c1 * f2 + e1,
    b1 * e2 + d1 * f2 + f1
  ];
}

export function applyToPoint(m: Mat, x: number, y: number): [number, number] {
  const [a, b, c, d, e, f] = m;
  return [a * x + c * y + e, b * x + d * y + f];
}

// Parsea el atributo transform="translate(...) rotate(...) scale(...) matrix(...)"
export function parseTransform(str?: string | null): Mat {
  if (!str) return IDENTITY;
  let result: Mat = IDENTITY;
  const re = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(str))) {
    const type = match[1];
    const args = match[2]
      .trim()
      .split(/[\s,]+/)
      .map(Number)
      .filter((n) => !Number.isNaN(n));
    let m: Mat = IDENTITY;
    switch (type) {
      case "matrix":
        if (args.length === 6) m = args as Mat;
        break;
      case "translate":
        m = [1, 0, 0, 1, args[0] || 0, args[1] || 0];
        break;
      case "scale": {
        const sx = args[0] ?? 1;
        const sy = args.length > 1 ? args[1] : sx;
        m = [sx, 0, 0, sy, 0, 0];
        break;
      }
      case "rotate": {
        const deg = args[0] || 0;
        const rad = (deg * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        if (args.length === 3) {
          const [, cx, cy] = args;
          const t1: Mat = [1, 0, 0, 1, cx, cy];
          const r: Mat = [cos, sin, -sin, cos, 0, 0];
          const t2: Mat = [1, 0, 0, 1, -cx, -cy];
          m = multiply(multiply(t1, r), t2);
        } else {
          m = [cos, sin, -sin, cos, 0, 0];
        }
        break;
      }
      case "skewX":
        m = [1, 0, Math.tan((args[0] * Math.PI) / 180), 1, 0, 0];
        break;
      case "skewY":
        m = [1, Math.tan((args[0] * Math.PI) / 180), 0, 1, 0, 0];
        break;
    }
    result = multiply(result, m);
  }
  return result;
}

export function polylineLength(points: [number, number][]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1];
    const [x2, y2] = points[i];
    len += Math.hypot(x2 - x1, y2 - y1);
  }
  return len;
}
