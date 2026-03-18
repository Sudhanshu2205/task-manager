import mongoose from "mongoose";

const TaskSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["pending", "in-progress", "completed"],
      default: "pending",
      index: true,
    },
  },
  { timestamps: true }
);

TaskSchema.index({ owner: 1, createdAt: -1 });
TaskSchema.index({ owner: 1, title: 1 });

export default mongoose.models.Task || mongoose.model("Task", TaskSchema);
