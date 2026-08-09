import { destroyClientSession } from "@/lib/client-auth";

export async function POST() {
  await destroyClientSession();
  return Response.json({ ok: true });
}
