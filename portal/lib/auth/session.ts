import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { db } from "../../server/db";

const cookieName = "coordenapp_session";
const lifetimeSeconds = 8 * 60 * 60;
function signingKey() {
  const key = process.env.SESSION_SECRET;
  if (!key || Buffer.from(key, "base64url").length < 32) throw new Error("SESSION_SECRET deve ser uma chave aleatória de pelo menos 32 bytes em base64url.");
  return new TextEncoder().encode(key);
}

export type CurrentUser = { id: string; name: string; role: "teacher" | "coordination" | "admin"; sessionVersion: number };

export async function createSessionToken(user: CurrentUser) {
  return new SignJWT({ ver: user.sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${lifetimeSeconds}s`)
    .sign(signingKey());
}

export async function setSessionCookie(token: string) {
  (await cookies()).set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: lifetimeSeconds,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(cookieName);
}

export async function currentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, signingKey(), { algorithms: ["HS256"] });
    if (!payload.sub || typeof payload.ver !== "number") return null;
    const result = await db.query(
      "SELECT id, full_name, role, session_version FROM teachers WHERE id = $1 AND active = true AND session_version = $2",
      [payload.sub, payload.ver],
    );
    if (!result.rowCount) return null;
    const row = result.rows[0];
    return { id: row.id, name: row.full_name, role: row.role, sessionVersion: row.session_version };
  } catch {
    return null;
  }
}

export async function requireRole(role: CurrentUser["role"]): Promise<CurrentUser | null> {
  const user = await currentUser();
  return user?.role === role ? user : null;
}
