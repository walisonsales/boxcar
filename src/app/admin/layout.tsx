import Link from "next/link";
import type { ReactNode } from "react";
import { getSessionUser } from "@/lib/auth";
import AdminLogout from "@/components/admin/AdminLogout";

interface NavItem {
  href: string;
  label: string;
  superadminOnly?: boolean;
}

const NAV: NavItem[] = [
  { href: "/admin", label: "Painel", superadminOnly: true },
  { href: "/admin/servicos", label: "Serviços" },
  { href: "/admin/veiculos", label: "Veículos" },
  { href: "/admin/horarios", label: "Horários" },
  { href: "/admin/reservas", label: "Reservas", superadminOnly: true },
  { href: "/admin/clientes", label: "Clientes" },
  { href: "/admin/indicacoes", label: "Indicação" },
  { href: "/admin/relatorio", label: "Relatório", superadminOnly: true },
  { href: "/admin/config", label: "Configurações", superadminOnly: true },
  { href: "/admin/usuarios", label: "Usuários", superadminOnly: true },
];

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getSessionUser();
  const isSuper = user?.role === "superadmin";
  const items = NAV.filter((i) => !i.superadminOnly || isSuper);

  return (
    <div className="min-h-screen">
      {user && (
        <header className="border-b border-line bg-ink">
          <div className="mx-auto flex min-h-14 w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-2 sm:min-h-16">
            <Link href="/admin" className="font-display text-xl font-bold uppercase tracking-wider">
              Box <span className="text-brand">Car</span> · Admin
            </Link>
            <div className="flex shrink-0 items-center gap-3">
              <span className="hidden whitespace-nowrap text-xs uppercase tracking-widest sm:block">
                <span className="text-mist">{user.name}</span>
                {isSuper && (
                  <span className="ml-2 rounded border border-brand/50 px-1.5 py-0.5 text-[10px] font-bold text-brand">
                    SUPERADMIN
                  </span>
                )}
              </span>
              <Link href="/" className="whitespace-nowrap text-xs uppercase tracking-widest text-mist transition-colors hover:text-brand">
                Ver site
              </Link>
              <AdminLogout />
            </div>
          </div>
          <nav className="mx-auto flex w-full max-w-6xl gap-1 overflow-x-auto border-t border-line px-5 pb-3 pt-1">
            {items.map((i) => (
              <AdminLink key={i.href} href={i.href} label={i.label} />
            ))}
          </nav>
        </header>
      )}
      <main className="mx-auto w-full max-w-6xl px-5 py-10">{children}</main>
    </div>
  );
}

function AdminLink({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="whitespace-nowrap rounded px-3 py-1.5 text-xs font-semibold uppercase tracking-widest text-mist transition-colors hover:bg-graphite hover:text-brand"
    >
      {label}
    </Link>
  );
}
