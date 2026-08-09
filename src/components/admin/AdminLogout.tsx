"use client";

import { useRouter } from "next/navigation";

export default function AdminLogout() {
  const router = useRouter();

  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={logout}
      className="whitespace-nowrap text-xs uppercase tracking-widest text-mist transition-colors hover:text-brand"
    >
      Sair
    </button>
  );
}
