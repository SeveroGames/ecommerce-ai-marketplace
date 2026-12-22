import { SignJWT, jwtVerify } from "jose";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET ?? "dev-only-secret-change-in-production"
);

export interface SessionPayload {
  userId: string;
  email: string;
  fullName: string;
  role: "ADMIN" | "VENDOR" | "CUSTOMER" | "SUPPORT";
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload, "cognito:groups": [payload.role] })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(secret);
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      fullName: String(payload.fullName),
      role: payload.role as SessionPayload["role"],
    };
  } catch {
    return null;
  }
}
