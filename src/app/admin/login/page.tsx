"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Erro ao entrar.");
        return;
      }
      router.push(json.role === "superadmin" ? "/admin" : "/admin/servicos");
      router.refresh();
    } catch {
      setError("Erro de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-5">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-xl border border-line bg-coal p-8"
      >
        <h1 className="font-display text-3xl font-bold uppercase tracking-tight">
          Box <span className="text-brand">Car</span> · Admin
        </h1>
        <p className="mt-2 text-sm text-mist">
          Acesso restrito à administração.
        </p>

        <label className="mb-1.5 mt-6 block text-xs font-semibold uppercase tracking-widest text-mist">
          Usuário
        </label>
        <input
          type="text"
          className="field"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoFocus
          autoComplete="username"
        />

        <label className="mb-1.5 mt-4 block text-xs font-semibold uppercase tracking-widest text-mist">
          Senha
        </label>
        <input
          type="password"
          className="field"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />

        {error && (
          <p className="mt-3 rounded-md border border-brand/40 bg-brand-soft px-3 py-2 text-sm">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || !username.trim() || !password}
          className="btn btn-brand mt-6 w-full disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </div>
  );
}
