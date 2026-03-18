import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Task from "@/models/Task";
import { failure, parseJson, success } from "@/lib/api";
import { getUserFromRequest } from "@/lib/auth";
import { decrypt, encrypt } from "@/utils/encrypt";
import { validateTaskPayload } from "@/lib/validation";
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

async function getOwnedTask(taskId, userId) {
  if (!mongoose.Types.ObjectId.isValid(taskId)) {
    return { error: failure("Invalid task id", { status: 400 }) };
  }

  const task = await Task.findOne({ _id: taskId, owner: userId });
  if (!task) {
    return { error: failure("Task not found", { status: 404 }) };
  }

  return { task };
}

export async function GET(request, { params }) {
  const authUser = getUserFromRequest(request);
  if (!authUser) {
    return failure("Unauthorized", { status: 401 });
  }

  await connectDB();
  const { task, error } = await getOwnedTask(params.id, authUser.id);
  if (error) {
    return error;
  }

  return createEncryptedResponse({ task: serializeTask(task) }, request, {
    status: 200,
  });
}

export async function PATCH(request, { params }) {
  const authUser = getUserFromRequest(request);
  if (!authUser) {
    return failure("Unauthorized", { status: 401 });
  }

  await connectDB();
  const { task, error } = await getOwnedTask(params.id, authUser.id);
  if (error) {
    return error;
  }

  try {
    const body = await decryptRequest(request);
    const validation = validateTaskPayload(body, "update");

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

    if (Object.hasOwn(body, "title")) {
      task.title = validation.values.title;
    }

    if (Object.hasOwn(body, "description")) {
      task.description = encrypt(validation.values.description);
    }

    if (Object.hasOwn(body, "status")) {
      task.status = validation.values.status;
    }

    await task.save();

    return createEncryptedResponse(
      {
        message: "Task updated successfully",
        task: serializeTask(task),
      },
      request,
      { status: 200 }
    );
  } catch (patchError) {
    return createEncryptedResponse(
      {
        error: {
          message: patchError.message || "Unable to update task",
        },
      },
      request,
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  const authUser = getUserFromRequest(request);
  if (!authUser) {
    return failure("Unauthorized", { status: 401 });
  }

  await connectDB();
  const { task, error } = await getOwnedTask(params.id, authUser.id);
  if (error) {
    return error;
  }

  await task.deleteOne();
  return createEncryptedResponse(
    { message: "Task deleted successfully" },
    request,
    { status: 200 }
  );
}
