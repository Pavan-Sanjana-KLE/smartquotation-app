import { getSession } from "@/lib/session";
import type { User } from "@/generated-client";

export async function createUserSession(
  user: Pick<User, "id" | "username" | "email" | "role" | "mustChangePassword"> & {
    passwordHash?: string | null;
    googleId?: string | null;
  },
) {
  const session = await getSession();
  session.userId = user.id;
  session.username = user.username;
  session.email = user.email;
  session.role = user.role;
  session.mustChangePassword = user.mustChangePassword;
  session.hasPassword = Boolean(user.passwordHash);
  session.googleLinked = Boolean(user.googleId);
  session.isLoggedIn = true;
  await session.save();
}
