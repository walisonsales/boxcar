import { prisma } from "@/lib/db";
import { requireSuperadminApi, hashPassword } from "@/lib/auth";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireSuperadminApi();
  if (!session) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }
  const { id } = await params;

  let body: {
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

  const target = await prisma.adminUser.findUnique({ where: { id } });
  if (!target) {
    return Response.json({ error: "Usuário não encontrado" }, { status: 404 });
  }

  const data: {
    name?: string;
    role?: string;
    active?: boolean;
    passwordHash?: string;
  } = {};

  if (body.name !== undefined) {
    const name = body.name.trim();
    if (!name) {
      return Response.json({ error: "Nome inválido" }, { status: 400 });
    }
    data.name = name;
  }
  if (body.role !== undefined) {
    if (body.role !== "superadmin" && body.role !== "admin") {
      return Response.json({ error: "Perfil inválido" }, { status: 400 });
    }
    data.role = body.role;
  }
  if (body.active !== undefined) {
    if (target.id === session.id && body.active === false) {
      return Response.json(
        { error: "Você não pode desativar a si mesmo" },
        { status: 400 },
      );
    }
    data.active = body.active;
  }
  if (body.password !== undefined) {
    if (body.password.length < 6) {
      return Response.json(
        { error: "Senha deve ter no mínimo 6 caracteres" },
        { status: 400 },
      );
    }
    data.passwordHash = hashPassword(body.password);
  }

  const user = await prisma.adminUser.update({
    where: { id },
    data,
    select: {
      id: true,
      username: true,
      name: true,
      role: true,
      active: true,
      createdAt: true,
    },
  });
  return Response.json({ user });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireSuperadminApi();
  if (!session) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }
  const { id } = await params;

  const target = await prisma.adminUser.findUnique({ where: { id } });
  if (!target) {
    return Response.json({ error: "Usuário não encontrado" }, { status: 404 });
  }
  if (target.id === session.id) {
    return Response.json(
      { error: "Você não pode excluir a si mesmo" },
      { status: 400 },
    );
  }
  const superCount = await prisma.adminUser.count({
    where: { role: "superadmin", active: true },
  });
  if (target.role === "superadmin" && superCount <= 1) {
    return Response.json(
      { error: "Não é possível excluir o último superadmin" },
      { status: 400 },
    );
  }

  await prisma.adminUser.delete({ where: { id } });
  return Response.json({ ok: true });
}
