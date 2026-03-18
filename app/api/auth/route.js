import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/User";
import { failure, parseJson, success } from "@/lib/api";
import {
  generateToken,
  getCookieOptions,
  getUserFromRequest,
  TOKEN_COOKIE_NAME,
} from "@/lib/auth";
import { validateAuthPayload } from "@/lib/validation";
import { comparePassword, hashPassword } from "@/utils/encrypt";

function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    username: user.username,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export async function GET(request) {
  const authUser = getUserFromRequest(request);

  if (!authUser) {
    return failure("Unauthorized", { status: 401 });
  }

  await connectDB();
  const user = await User.findById(authUser.id).select("-password");

  if (!user) {
    return failure("User not found", { status: 404 });
  }

  return success({ user: sanitizeUser(user) });
}

export async function POST(request) {
  await connectDB();

  try {
    const body = await parseJson(request);
    const action = body.action;

    if (!["register", "login"].includes(action)) {
      return failure("Unsupported auth action", { status: 400 });
    }

    const validation = validateAuthPayload(body, action);
    if (!validation.isValid) {
      return failure("Validation failed", {
        status: 422,
        details: validation.errors,
      });
    }

    const { username, email, password } = validation.values;

    if (action === "register") {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return failure("User already exists with this email", { status: 409 });
      }

      const hashedPassword = await hashPassword(password);
      const user = await User.create({
        username,
        email,
        password: hashedPassword,
      });

      const token = generateToken(user);
      const response = success(
        { message: "Registration successful", user: sanitizeUser(user) },
        { status: 201 }
      );

      response.cookies.set(TOKEN_COOKIE_NAME, token, getCookieOptions());
      return response;
    }

    const user = await User.findOne({ email });
    if (!user) {
      return failure("Invalid credentials", { status: 401 });
    }

    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
      return failure("Invalid credentials", { status: 401 });
    }

    const token = generateToken(user);
    const response = success({
      message: "Login successful",
      user: sanitizeUser(user),
    });

    response.cookies.set(TOKEN_COOKIE_NAME, token, getCookieOptions());
    return response;
  } catch (error) {
    return failure(error.message || "Unable to process authentication request", {
      status: 500,
    });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ message: "Logged out successfully" });
  response.cookies.set(TOKEN_COOKIE_NAME, "", {
    ...getCookieOptions(),
    maxAge: 0,
  });
  return response;
}
