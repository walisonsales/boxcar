import { prisma } from "@/lib/db";
import { requireSuperadminApi, hashPassword } from "@/lib/auth";

export async function GET() {
  if (!(await requireSuperadminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }
  const users = await prisma.adminUser.findMany({
    orderBy: [{ role: "asc" }, { username: "asc" }],
    select: {
      id: true,
      username: true,
      name: true,
      role: true,
      active: true,
      createdAt: true,
    },
  });
  return Response.json({ users });
}

export async function POST(request: Request) {
  const session = await requireSuperadminApi();
  if (!session) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }

  let body: {
    username?: string;
    name?: string;
    password?: string;
    role?: string;
    active?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  const username = body.username?.trim().toLowerCase() ?? "";
  const name = body.name?.trim() ?? "";
  const password = body.password ?? "";
  const role = body.role === "superadmin" ? "superadmin" : "admin";

  if (!username || !name || password.length < 6) {
    return Response.json(
      { error: "Preencha usuário, nome e senha (mínimo 6 caracteres)" },
      { status: 400 },
    );
  }
  if (!/^[a-z0-9._-]+$/.test(username)) {
    return Response.json(
      { error: "Usuário inválido. Use apenas letras, números, ponto, traço ou underline." },
      { status: 400 },
    );
  }

  const existing = await prisma.adminUser.findUnique({ where: { username } });
  if (existing) {
    return Response.json({ error: "Este usuário já existe" }, { status: 409 });
  }

  const user = await prisma.adminUser.create({
    data: {
      username,
      name,
      passwordHash: hashPassword(password),
      role,
      active: body.active ?? true,
    },
    select: {
      id: true,
      username: true,
      name: true,
      role: true,
      active: true,
      createdAt: true,
    },
  });
  return Response.json({ user }, { status: 201 });
}
