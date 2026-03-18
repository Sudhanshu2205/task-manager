import connectDB from "@/lib/db";
import Task from "@/models/Task";
import { failure, parseJson, success } from "@/lib/api";
import { getUserFromRequest } from "@/lib/auth";
import {
  escapeRegex,
  parseTaskQuery,
  validateTaskPayload,
} from "@/lib/validation";
import { decrypt, encrypt } from "@/utils/encrypt";
import { decryptRequest, createEncryptedResponse } from "@/lib/e2eMiddleware";

function serializeTask(task) {
  return {
    id: task._id.toString(),
    title: task.title,
    description: decrypt(task.description),
    status: task.status,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}

export async function GET(request) {
  const authUser = getUserFromRequest(request);
  if (!authUser) {
    return failure("Unauthorized", { status: 401 });
  }

  await connectDB();

  const { searchParams } = new URL(request.url);
  const { page, limit, status, search } = parseTaskQuery(searchParams);
  const query = { owner: authUser.id };

  if (status) {
    query.status = status;
  }

  if (search) {
    query.title = { $regex: escapeRegex(search), $options: "i" };
  }

  const [tasks, total] = await Promise.all([
    Task.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Task.countDocuments(query),
  ]);

  const responseData = {
    data: tasks.map(serializeTask),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
    filters: {
      status: status || null,
      search: search || "",
    },
  };

  return createEncryptedResponse(responseData, request, { status: 200 });
}

export async function POST(request) {
  const authUser = getUserFromRequest(request);
  if (!authUser) {
    return failure("Unauthorized", { status: 401 });
  }

  await connectDB();

  try {
    const body = await decryptRequest(request);
    const validation = validateTaskPayload(body, "create");

    if (!validation.isValid) {
      return createEncryptedResponse(
        {
          error: {
            message: "Validation failed",
            details: validation.errors,
          },
        },
        request,
        { status: 422 }
      );
    }

    const task = await Task.create({
      owner: authUser.id,
      title: validation.values.title,
      description: encrypt(validation.values.description),
      status: validation.values.status || "pending",
    });

    return createEncryptedResponse(
      {
        message: "Task created successfully",
        task: serializeTask(task),
      },
      request,
      { status: 201 }
    );
  } catch (error) {
    return createEncryptedResponse(
      {
        error: {
          message: error.message || "Unable to create task",
        },
      },
      request,
      { status: 500 }
    );
  }
}
