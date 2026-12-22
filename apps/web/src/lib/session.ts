import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifySession, SessionPayload } from "./auth";

export async function requireRole(
  allowedRoles: SessionPayload["role"][],
  loginRole: SessionPayload["role"],
  redirectPath: string
): Promise<SessionPayload> {
  const cookieStore = await cookies();
  const token = cookieStore.get("id_token")?.value;

  if (!token) {
    redirect(`/login?role=${loginRole}&redirect=${encodeURIComponent(redirectPath)}`);
  }

  const session = await verifySession(token);
  if (!session || !allowedRoles.includes(session.role)) {
    redirect(`/login?role=${loginRole}&redirect=${encodeURIComponent(redirectPath)}`);
  }

  return session;
}
