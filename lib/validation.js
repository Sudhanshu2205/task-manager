const TASK_STATUSES = ["pending", "in-progress", "completed"];

function normalizeString(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function validateAuthPayload(payload, mode) {
  const username = normalizeString(payload.username);
  const email = normalizeString(payload.email).toLowerCase();
  const password = typeof payload.password === "string" ? payload.password : "";
  const errors = [];

  if (mode === "register" && username.length < 3) {
    errors.push("Username must be at least 3 characters long.");
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    errors.push("A valid email address is required.");
  }

  if (password.length < 8) {
    errors.push("Password must be at least 8 characters long.");
  }

  return {
    isValid: errors.length === 0,
    errors,
    values: { username, email, password },
  };
}

export function validateTaskPayload(payload, mode = "create") {
  const title = normalizeString(payload.title);
  const description = normalizeString(payload.description);
  const status = normalizeString(payload.status);
  const errors = [];

  if (mode === "create" || Object.hasOwn(payload, "title")) {
    if (!title || title.length < 3 || title.length > 120) {
      errors.push("Title must be between 3 and 120 characters.");
    }
  }

  if (Object.hasOwn(payload, "description") && description.length > 1000) {
    errors.push("Description cannot exceed 1000 characters.");
  }

  if (Object.hasOwn(payload, "status") && !TASK_STATUSES.includes(status)) {
    errors.push(`Status must be one of: ${TASK_STATUSES.join(", ")}.`);
  }

  return {
    isValid: errors.length === 0,
    errors,
    values: { title, description, status },
  };
}

export function parseTaskQuery(searchParams) {
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10));
  const limit = Math.min(
    20,
    Math.max(1, Number.parseInt(searchParams.get("limit") || "10", 10))
  );
  const status = normalizeString(searchParams.get("status"));
  const search = normalizeString(searchParams.get("search"));

  return {
    page,
    limit,
    status: TASK_STATUSES.includes(status) ? status : "",
    search,
  };
}

export { TASK_STATUSES };
