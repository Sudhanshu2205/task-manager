import jwt from "jsonwebtoken";

export const TOKEN_COOKIE_NAME = "access_token";

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is not configured.");
}

export function generateToken(user) {
  return jwt.sign(
    {
      id: user._id?.toString?.() ?? user.id,
      email: user.email,
      username: user.username,
    },
    JWT_SECRET,
    { expiresIn: "1d" }
  );
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

export function getCookieOptions() {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    path: "/",
    maxAge: 60 * 60 * 24,
  };
}

export function readTokenFromRequest(request) {
  const cookieToken = request.cookies.get(TOKEN_COOKIE_NAME)?.value;
  const authHeader = request.headers.get("authorization");
  const headerToken = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;

  return cookieToken || headerToken || null;
}

export function getUserFromRequest(request) {
  const token = readTokenFromRequest(request);

  if (!token) {
    return null;
  }

  try {
    return verifyToken(token);
  } catch {
    return null;
  }
}
