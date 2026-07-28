import Link from "next/link";
import { getWhatsappLink } from "@/lib/whatsapp";

const PIECE_PATH =
  "M 40 10 H 160 A 30 30 0 0 1 190 40 V 160 A 30 30 0 0 1 160 190 H 40 A 30 30 0 0 1 10 160 V 40 A 30 30 0 0 1 40 10 Z";

export default function LandingPage() {
  return (
    <div>
      {/* HERO */}
      <section className="blueprint-bg relative overflow-hidden border-b border-steel-700">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 sm:py-24 lg:grid-cols-2">
          <div>
            <p className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-laser">
              Corte láser a medida · Uruguay
            </p>
            <h1 className="font-display text-4xl font-bold leading-[1.05] text-steel-100 sm:text-5xl lg:text-6xl">
              Cortamos exactamente lo que diseñaste.
            </h1>
            <p className="mt-5 max-w-md text-lg text-steel-300">
              Subí tu archivo o armá una pieza desde cero. Vas a ver el precio al instante, sin
              vueltas.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/subir-archivo"
                className="rounded-lg bg-laser px-6 py-3 font-medium text-white transition hover:bg-laser-dim"
              >
                Subir un archivo
              </Link>
              <Link
                href="/crear-pieza"
                className="rounded-lg border border-steel-500 px-6 py-3 font-medium text-steel-100 transition hover:border-laser hover:text-laser"
              >
                Crear una pieza
              </Link>
            </div>
          </div>

          <div className="relative mx-auto aspect-square w-full max-w-sm">
            <svg viewBox="0 0 200 200" className="h-full w-full" role="img" aria-label="Pieza de corte láser">
              <path d={PIECE_PATH} fill="none" stroke="#2C343A" strokeWidth="1" />
              <circle cx="100" cy="100" r="28" fill="none" stroke="#2C343A" strokeWidth="1" />
              <path
                d={PIECE_PATH}
                fill="none"
                stroke="#FF4A1C"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="14 10"
                className="animate-dash-trace"
              />
              <circle r="4" fill="#FF7A4D">
                <animateMotion dur="6s" repeatCount="indefinite" path={PIECE_PATH} rotate="auto" />
              </circle>
            </svg>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-between px-2 font-mono text-[11px] text-steel-400">
              <span>200 × 200 mm</span>
              <span>R30</span>
            </div>
          </div>
        </div>
      </section>

      {/* TRES CAMINOS */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
        <div className="grid gap-5 sm:grid-cols-3">
          <PathCard
            eyebrow="01 · Ya tenés el diseño"
            title="Subir un archivo"
            description="SVG o DXF. Detectamos las medidas, calculamos el corte y te mostramos el precio."
            href="/subir-archivo"
            cta="Subir archivo"
          />
          <PathCard
            eyebrow="02 · Empezar de cero"
            title="Crear una pieza"
            description="Rectángulo, círculo o arandela. Definí las medidas y agregá texto si querés."
            href="/crear-pieza"
            cta="Crear pieza"
          />
          <PathCard
            eyebrow="03 · Preferís hablar"
            title="Hablar con una persona"
            description="Te derivamos directo a WhatsApp para resolver tu consulta."
            href={getWhatsappLink()}
            cta="Abrir WhatsApp"
            external
          />
        </div>
      </section>
    </div>
  );
}

function PathCard({
  eyebrow,
  title,
  description,
  href,
  cta,
  external
}: {
  eyebrow: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  external?: boolean;
}) {
  const content = (
    <div className="corner-ticks group flex h-full flex-col justify-between rounded-lg border border-steel-700 bg-steel-900 p-6 transition hover:border-laser/60">
      <div>
        <p className="font-mono text-xs uppercase tracking-widest text-steel-400">{eyebrow}</p>
        <h3 className="mt-3 font-display text-xl font-bold text-steel-100">{title}</h3>
        <p className="mt-2 text-sm text-steel-300">{description}</p>
      </div>
      <span className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-laser">
        {cta}
        <span className="transition group-hover:translate-x-1">→</span>
      </span>
    </div>
  );

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className="block h-full">
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className="block h-full">
      {content}
    </Link>
  );
}
