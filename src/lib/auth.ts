import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { hashPassword, verifyPassword } from "@/lib/password";

export { hashPassword, verifyPassword };

const COOKIE_NAME = "bc_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export type Role = "superadmin" | "admin";

export interface SessionUser {
  id: string;
  username: string;
  name: string;
  role: Role;
}

function secretKey(): Uint8Array {
  return new TextEncoder().encode(
    process.env.JWT_SECRET || "dev-secret-troque-em-prod",
  );
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ["HS256"],
    });
    const { sub, username, name, role } = payload;
    if (
      typeof sub !== "string" ||
      typeof username !== "string" ||
      typeof name !== "string" ||
      (role !== "superadmin" && role !== "admin")
    ) {
      return null;
    }
    return { id: sub, username, name, role };
  } catch {
    return null;
  }
}

export async function createSession(user: SessionUser): Promise<void> {
  const store = await cookies();
  const token = await new SignJWT({
    username: user.username,
    name: user.name,
    role: user.role,
  })
    .setSubject(user.id)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey());
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

/** Redireciona para o login se não estiver autenticado (qualquer perfil). */
export async function requireAdminPage(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  return user;
}

/** Apenas SUPERADMIN: usuários não-superadmin são levados para /admin/servicos. */
export async function requireSuperadminPage(): Promise<SessionUser> {
  const user = await requireAdminPage();
  if (user.role !== "superadmin") redirect("/admin/servicos");
  return user;
}

/** Qualquer perfil autenticado. */
export async function requireAdminApi(): Promise<SessionUser | null> {
  return getSessionUser();
}

/** Apenas SUPERADMIN. */
export async function requireSuperadminApi(): Promise<SessionUser | null> {
  const user = await getSessionUser();
  if (!user || user.role !== "superadmin") return null;
  return user;
}
