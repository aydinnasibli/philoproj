"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteUser, setUserRole } from "@/app/admin/actions";
import { buttonClass, Table, tdClass } from "./ui";

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  imageUrl: string;
  createdAt: number;
  lastSignInAt: number | null;
  isAdmin: boolean;
};

function day(ms: number | null) {
  return ms ? new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";
}

export default function UsersTable({ users, currentUserId }: { users: AdminUserRow[]; currentUserId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: "error" | "ok"; text: string } | null>(null);

  function run(userId: string, task: () => ReturnType<typeof deleteUser>, okText: string) {
    setMessage(null);
    setBusyId(userId);
    startTransition(async () => {
      const res = await task();
      setBusyId(null);
      if (!res.ok) setMessage({ kind: "error", text: res.error });
      else {
        setMessage({ kind: "ok", text: okText });
        router.refresh();
      }
    });
  }

  return (
    <div className="grid gap-3">
      <p role="status" aria-live="polite" className="m-0 min-h-5 font-sans text-sm">
        {message && (
          <span className={message.kind === "error" ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}>
            {message.text}
          </span>
        )}
      </p>
      <Table head={["User", "Joined", "Last sign-in", "Role", ""]}>
        {users.map((u) => {
          const isMe = u.id === currentUserId;
          const busy = pending && busyId === u.id;
          return (
            <tr key={u.id}>
              <td className={tdClass}>
                <div className="flex items-center gap-3">
                  {u.imageUrl ? (
                    <Image src={u.imageUrl} alt="" width={32} height={32} className="rounded-full" />
                  ) : (
                    <span className="size-8 rounded-full bg-zinc-200 dark:bg-stone-800" />
                  )}
                  <div className="min-w-0">
                    <div className="font-medium">
                      {u.name || "—"} {isMe && <span className="font-normal text-zinc-500">(you)</span>}
                    </div>
                    <div className="truncate text-xs text-zinc-500 dark:text-stone-400">{u.email}</div>
                  </div>
                </div>
              </td>
              <td className={tdClass}>{day(u.createdAt)}</td>
              <td className={tdClass}>{day(u.lastSignInAt)}</td>
              <td className={tdClass}>{u.isAdmin ? "Admin" : "User"}</td>
              <td className={`${tdClass} whitespace-nowrap text-right`}>
                <div className="flex justify-end gap-2">
                  {!(isMe && u.isAdmin) && (
                    <button
                      type="button"
                      disabled={busy}
                      className={buttonClass.secondary}
                      onClick={() => {
                        const makeAdmin = !u.isAdmin;
                        if (makeAdmin && !window.confirm(`Give ${u.name || u.email} full admin access?`)) return;
                        run(
                          u.id,
                          () => setUserRole(u.id, makeAdmin),
                          makeAdmin
                            ? "Admin role given. It takes effect the next time they load a page (up to a minute)."
                            : "Admin role removed.",
                        );
                      }}
                    >
                      {u.isAdmin ? "Remove admin" : "Make admin"}
                    </button>
                  )}
                  {!isMe && (
                    <button
                      type="button"
                      disabled={busy}
                      className={buttonClass.danger}
                      onClick={() => {
                        if (
                          !window.confirm(
                            `Delete ${u.name || u.email}? Their account, notes, conversations and progress are removed permanently.`,
                          )
                        ) {
                          return;
                        }
                        run(u.id, () => deleteUser(u.id), "User deleted.");
                      }}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </td>
            </tr>
          );
        })}
      </Table>
    </div>
  );
}
