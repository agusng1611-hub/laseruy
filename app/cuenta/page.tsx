"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CuentaPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "signup" ? { name, email, password } : { email, password })
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.error || "Ocurrió un error.");
      } else {
        router.push("/");
        router.refresh();
      }
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm px-5 py-16">
      <h1 className="font-display text-2xl font-bold text-steel-100">
        {mode === "login" ? "Iniciar sesión" : "Crear cuenta"}
      </h1>
      <p className="mt-2 text-sm text-steel-400">
        No es necesario para comprar: podés seguir como invitado en cualquier momento.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {mode === "signup" && (
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre"
            required
            className="w-full rounded-md border border-steel-600 bg-steel-950 px-3 py-2.5 text-steel-100 outline-none focus:border-laser"
          />
        )}
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          required
          className="w-full rounded-md border border-steel-600 bg-steel-950 px-3 py-2.5 text-steel-100 outline-none focus:border-laser"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Contraseña"
          required
          className="w-full rounded-md border border-steel-600 bg-steel-950 px-3 py-2.5 text-steel-100 outline-none focus:border-laser"
        />
        {error && <p className="text-sm text-laser-glow">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-laser px-6 py-2.5 font-medium text-white transition hover:bg-laser-dim disabled:opacity-50"
        >
          {loading ? "Un momento…" : mode === "login" ? "Iniciar sesión" : "Crear cuenta"}
        </button>
      </form>

      <button
        onClick={() => setMode(mode === "login" ? "signup" : "login")}
        className="mt-4 text-sm text-steel-400 underline hover:text-steel-200"
      >
        {mode === "login" ? "¿No tenés cuenta? Creá una" : "¿Ya tenés cuenta? Iniciá sesión"}
      </button>
    </div>
  );
}
