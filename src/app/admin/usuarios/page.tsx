"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";

interface AdminUserDto {
  id: string;
  username: string;
  name: string;
  role: "superadmin" | "admin";
  active: boolean;
  createdAt: string;
}

const EMPTY = { username: "", name: "", password: "", role: "admin" as "admin" | "superadmin", active: true };

export default function UsersAdmin() {
  const [users, setUsers] = useState<AdminUserDto[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/users", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled) setUsers(json.users ?? []);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const reload = async () => {
    const res = await fetch("/api/admin/users", { cache: "no-store" });
    const json = await res.json();
    setUsers(json.users ?? []);
  };

  const create = async () => {
    setSaving(true);
    setError("");
    setMsg("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Erro ao criar usuário.");
        return;
      }
      setForm(EMPTY);
      setMsg(`Usuário "${json.user.username}" criado.`);
      await reload();
      setTimeout(() => setMsg(""), 3000);
    } finally {
      setSaving(false);
    }
  };

  const update = async (
    id: string,
    patch: { role?: string; active?: boolean; password?: string },
  ) => {
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Erro ao atualizar.");
      return;
    }
    setMsg("Usuário atualizado.");
    await reload();
    setTimeout(() => setMsg(""), 3000);
  };

  const remove = async (u: AdminUserDto) => {
    if (!confirm(`Excluir o usuário "${u.username}"?`)) return;
    const res = await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Erro ao excluir.");
      return;
    }
    setMsg("Usuário excluído.");
    await reload();
    setTimeout(() => setMsg(""), 3000);
  };

  return (
    <div>
      <h1 className="font-display text-4xl font-bold uppercase tracking-tight">Usuários</h1>
      <p className="mt-2 text-sm text-mist">
        Gerencie os acessos ao painel. <span className="text-brand">Superadmin</span> tem acesso total;
        <span className="ml-1 text-brand">Admin</span> pode editar serviços e horários.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <h2 className="font-display text-xl font-bold uppercase tracking-wide">Acessos existentes</h2>
          <div className="mt-4 space-y-3">
            {users.length === 0 && (
              <p className="rounded-md border border-dashed border-line p-6 text-sm text-mist">
                Nenhum usuário ainda.
              </p>
            )}
            {users.map((u) => (
              <div key={u.id} className={`card p-5 ${!u.active ? "opacity-60" : ""}`}>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 font-semibold">
                      {u.name}
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
                          u.role === "superadmin"
                            ? "border border-brand/50 text-brand"
                            : "border border-line text-mist"
                        }`}
                      >
                        {u.role === "superadmin" ? "Superadmin" : "Admin"}
                      </span>
                      {!u.active && (
                        <span className="rounded border border-amber-500/50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-amber-400">
                          Desativado
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-mist">@{u.username}</div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => update(u.id, { role: u.role === "superadmin" ? "admin" : "superadmin" })}
                      className="btn btn-ghost !py-2 text-xs"
                    >
                      Tornar {u.role === "superadmin" ? "Admin" : "Superadmin"}
                    </button>
                    <button
                      type="button"
                      onClick={() => update(u.id, { active: !u.active })}
                      className="btn btn-ghost !py-2 text-xs"
                    >
                      {u.active ? "Desativar" : "Ativar"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const pwd = prompt(`Nova senha para ${u.username} (mín. 6 caracteres):`);
                        if (pwd) update(u.id, { password: pwd });
                      }}
                      className="btn btn-ghost !py-2 text-xs"
                    >
                      Redefinir senha
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(u)}
                      className="btn btn-ghost !border-brand/40 !py-2 text-xs text-brand"
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="font-display text-xl font-bold uppercase tracking-wide">Novo acesso</h2>
          <div className="card mt-4 space-y-4 p-5">
            <Field label="Nome">
              <input className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nome completo" />
            </Field>
            <Field label="Usuário (login)">
              <input className="field" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="ex.: joao" autoComplete="off" />
            </Field>
            <Field label="Senha (mín. 6 caracteres)">
              <input type="password" className="field" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••" autoComplete="new-password" />
            </Field>
            <Field label="Perfil">
              <select
                className="field"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as "admin" | "superadmin" })}
              >
                <option value="admin">Admin — serviços e horários</option>
                <option value="superadmin">Superadmin — acesso total</option>
              </select>
            </Field>

            {error && (
              <p className="rounded-md border border-brand/40 bg-brand-soft px-3 py-2 text-sm">{error}</p>
            )}
            {msg && <p className="rounded-md border border-emerald-500/40 bg-emerald-950/30 px-3 py-2 text-sm text-emerald-400">{msg}</p>}

            <button
              type="button"
              disabled={saving || !form.name.trim() || !form.username.trim() || form.password.length < 6}
              onClick={create}
              className="btn btn-brand w-full disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Criando..." : "Criar usuário"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-mist">
        {label}
      </label>
      {children}
    </div>
  );
}
