import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

const CLIENT_COOKIE = "bc_client";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function clientSecretKey(): Uint8Array {
  return new TextEncoder().encode(
    process.env.JWT_SECRET || "dev-secret-troque-em-prod",
  );
}

export async function createClientSession(phone: string): Promise<void> {
  const store = await cookies();
  const token = await new SignJWT({ phone })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(clientSecretKey());
  store.set(CLIENT_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function getClientPhone(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(CLIENT_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, clientSecretKey(), {
      algorithms: ["HS256"],
    });
    if (typeof payload.phone !== "string" || !payload.phone) return null;
    return payload.phone;
  } catch {
    return null;
  }
}

export async function destroyClientSession(): Promise<void> {
  const store = await cookies();
  store.delete(CLIENT_COOKIE);
}
