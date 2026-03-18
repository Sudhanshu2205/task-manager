import { getUserFromRequest } from "@/lib/auth";

export function authMiddleware(request) {
  const user = getUserFromRequest(request);

  if (!user) {
    throw new Error("Unauthorized");
  }

  return user;
}
