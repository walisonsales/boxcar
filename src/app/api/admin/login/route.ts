import { prisma } from "@/lib/db";
import { createSession, verifyPassword } from "@/lib/auth";

export async function POST(request: Request) {
  let body: { username?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  const username = body.username?.trim().toLowerCase() ?? "";
  const password = body.password ?? "";

  if (!username || !password) {
    return Response.json(
      { error: "Informe usuário e senha" },
      { status: 400 },
    );
  }

  const user = await prisma.adminUser.findUnique({ where: { username } });
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return Response.json({ error: "Usuário ou senha incorretos" }, { status: 401 });
  }

  if (!user.active) {
    return Response.json({ error: "Usuário desativado" }, { status: 403 });
  }

  await createSession({
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role === "superadmin" ? "superadmin" : "admin",
  });
  return Response.json({ ok: true, role: user.role, name: user.name });
}
