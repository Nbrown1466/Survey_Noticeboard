"use client";

import { useState } from "react";
import { Loader2, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ReviewLoginForm() {
  const [key, setKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/review/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ key }),
      });
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "No se ha podido iniciar la sesión.");
      window.location.reload();
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "No se ha podido iniciar la sesión.");
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16 sm:px-7">
      <form onSubmit={submit} className="border-2 border-black bg-white p-6 shadow-[6px_6px_0_#000]">
        <LockKeyhole aria-hidden="true" className="mb-4" />
        <h1 className="text-2xl font-black uppercase tracking-[-0.03em]">Revisión</h1>
        <p className="mt-2 text-sm text-black/70">Introduce la clave de revisión para moderar propuestas y ver los datos de la encuesta.</p>
        <label htmlFor="review-key" className="mt-6 block text-xs font-black uppercase tracking-[0.12em]">Clave</label>
        <input
          id="review-key"
          type="password"
          autoComplete="current-password"
          required
          value={key}
          onChange={(event) => setKey(event.target.value)}
          className="mt-2 h-12 w-full border-2 border-black px-3"
        />
        {error ? <p role="alert" className="mt-3 text-sm font-bold text-[#c2410c]">{error}</p> : null}
        <Button type="submit" disabled={loading} className="mt-5 h-12 w-full border-2 border-black bg-black font-black uppercase text-white hover:bg-[#4f6dff]">
          {loading ? <Loader2 aria-hidden="true" className="animate-spin" /> : null}
          Entrar
        </Button>
      </form>
    </main>
  );
}

export function ReviewLogoutButton() {
  return (
    <button
      type="button"
      className="text-xs font-bold uppercase tracking-[0.13em] text-white/65 hover:text-white"
      onClick={async () => {
        await fetch("/api/review/session", { method: "DELETE" });
        window.location.href = "/";
      }}
    >
      Cerrar sesión
    </button>
  );
}
