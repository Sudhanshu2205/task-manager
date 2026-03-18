"use client";

import { FormEvent, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type Task = {
  id: string;
  title: string;
  description: string;
  status: string;
  createdAt: string;
  updatedAt: string;
};

type DashboardClientProps = {
  user: {
    username: string;
    email: string;
  };
};

const emptyTask = {
  title: "",
  description: "",
  status: "pending",
};

async function fetchTasksRequest(page: number, status: string, search: string) {
  const params = new URLSearchParams({
    page: String(page),
    limit: "5",
  });

  if (status) {
    params.set("status", status);
  }

  if (search) {
    params.set("search", search);
  }

  const response = await fetch(`/api/tasks?${params.toString()}`, {
    credentials: "include",
  });
  const data = await response.json();

  return { response, data };
}

export default function DashboardClient({ user }: DashboardClientProps) {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [form, setForm] = useState(emptyTask);
  const [editingId, setEditingId] = useState("");
  const [isPending, startTransition] = useTransition();

  const loadTasks = async (
    nextPage = page,
    nextStatus = status,
    nextSearch = search
  ) => {
    setLoading(true);
    setError("");
    const { response, data } = await fetchTasksRequest(
      nextPage,
      nextStatus,
      nextSearch
    );

    if (!response.ok) {
      setError(data?.error?.message || "Unable to load tasks.");
      setLoading(false);
      return;
    }

    setTasks(data.data);
    setTotalPages(data.pagination.totalPages);
    setPage(data.pagination.page);
    setLoading(false);
  };

  useEffect(() => {
    const syncTasks = async () => {
      setLoading(true);
      setError("");

      const { response, data } = await fetchTasksRequest(1, status, search);

      if (!response.ok) {
        setError(data?.error?.message || "Unable to load tasks.");
        setLoading(false);
        return;
      }

      setTasks(data.data);
      setTotalPages(data.pagination.totalPages);
      setPage(data.pagination.page);
      setLoading(false);
    };

    void syncTasks();
  }, [status, search]);

  const resetForm = () => {
    setForm(emptyTask);
    setEditingId("");
  };

  const submitTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const endpoint = editingId ? `/api/tasks/${editingId}` : "/api/tasks";
    const method = editingId ? "PATCH" : "POST";

    const response = await fetch(endpoint, {
      method,
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(form),
    });

    const data = await response.json();

    if (!response.ok) {
      setError(
        data?.error?.details?.join(" ") ||
          data?.error?.message ||
          "Unable to save task."
      );
      return;
    }

    resetForm();
    await loadTasks();
  };

  const startEdit = (task: Task) => {
    setEditingId(task.id);
    setForm({
      title: task.title,
      description: task.description,
      status: task.status,
    });
  };

  const deleteTask = async (id: string) => {
    const response = await fetch(`/api/tasks/${id}`, {
      method: "DELETE",
      credentials: "include",
    });

    if (!response.ok) {
      const data = await response.json();
      setError(data?.error?.message || "Unable to delete task.");
      return;
    }

    if (editingId === id) {
      resetForm();
    }

    await loadTasks();
  };

  const logout = async () => {
    await fetch("/api/auth", { method: "DELETE", credentials: "include" });
    startTransition(() => {
      router.push("/login");
      router.refresh();
    });
  };

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,_#fffdf8,_#f8fafc_35%,_#eef2ff)] px-6 py-8 text-slate-900">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-4 rounded-[2rem] bg-slate-950 p-8 text-white shadow-[0_24px_80px_rgba(15,23,42,0.2)] lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-amber-300">
              Protected Dashboard
            </p>
            <h1 className="mt-3 text-4xl font-semibold">
              Welcome, {user.username}
            </h1>
            <p className="mt-2 text-sm text-slate-300">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            disabled={isPending}
            className="rounded-2xl border border-white/15 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Logout
          </button>
        </header>

        <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
            <div className="mb-6">
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-700">
                {editingId ? "Edit task" : "New task"}
              </p>
              <h2 className="mt-2 text-2xl font-semibold">
                {editingId ? "Update the selected task" : "Create a new task"}
              </h2>
            </div>

            <form className="space-y-4" onSubmit={submitTask}>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">
                  Title
                </span>
                <input
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-slate-400"
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  placeholder="Ship assessment project"
                  required
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">
                  Description
                </span>
                <textarea
                  className="min-h-32 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-slate-400"
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  placeholder="Encrypted before being stored in MongoDB"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">
                  Status
                </span>
                <select
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-slate-400"
                  value={form.status}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      status: event.target.value,
                    }))
                  }
                >
                  <option value="pending">Pending</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </label>

              {error ? <p className="text-sm text-rose-600">{error}</p> : null}

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  {editingId ? "Save changes" : "Create task"}
                </button>
                {editingId ? (
                  <button
                    type="button"
                    className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700"
                    onClick={resetForm}
                  >
                    Cancel
                  </button>
                ) : null}
              </div>
            </form>
          </section>

          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
            <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-700">
                  Your tasks
                </p>
                <h2 className="mt-2 text-2xl font-semibold">
                  Track work by status and search
                </h2>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-slate-400"
                  placeholder="Search title"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <select
                  className="rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-slate-400"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  <option value="">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>

            {loading ? (
              <p className="text-sm text-slate-500">Loading tasks...</p>
            ) : tasks.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
                No tasks found for this filter.
              </p>
            ) : (
              <div className="space-y-4">
                {tasks.map((task) => (
                  <article
                    key={task.id}
                    className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div>
                        <div className="flex items-center gap-3">
                          <h3 className="text-lg font-semibold text-slate-900">
                            {task.title}
                          </h3>
                          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
                            {task.status}
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-slate-600">
                          {task.description || "No description provided."}
                        </p>
                        <p className="mt-3 text-xs text-slate-400">
                          Created {new Date(task.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex gap-3">
                        <button
                          type="button"
                          className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                          onClick={() => startEdit(task)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="rounded-2xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white"
                          onClick={() => deleteTask(task.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            <div className="mt-6 flex items-center justify-between">
              <button
                type="button"
                className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={page <= 1 || loading}
                onClick={() => loadTasks(page - 1)}
              >
                Previous
              </button>
              <p className="text-sm text-slate-500">
                Page {page} of {totalPages}
              </p>
              <button
                type="button"
                className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={page >= totalPages || loading}
                onClick={() => loadTasks(page + 1)}
              >
                Next
              </button>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
