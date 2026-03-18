import { NextResponse } from "next/server";

export function success(data, options = {}) {
  const { status = 200 } = options;
  return NextResponse.json(data, { status });
}

export function failure(message, options = {}) {
  const { status = 400, details } = options;
  return NextResponse.json(
    {
      error: {
        message,
        ...(details ? { details } : {}),
      },
    },
    { status }
  );
}

export async function parseJson(request) {
  try {
    return await request.json();
  } catch {
    throw new Error("Invalid JSON body.");
  }
}
