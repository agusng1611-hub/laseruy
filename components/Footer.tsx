import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="border-t border-steel-700 py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 px-5 text-center text-sm text-steel-400 sm:flex-row sm:justify-between sm:text-left">
        <Logo className="text-base opacity-80" />
        <p>Corte láser por encargo · Montevideo, Uruguay</p>
      </div>
    </footer>
  );
}
