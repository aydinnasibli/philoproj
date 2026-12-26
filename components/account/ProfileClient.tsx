"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { useClerk, useReverification, useSession, useUser } from "@clerk/nextjs";
import { isReverificationCancelledError } from "@clerk/nextjs/errors";
import SignInButton from "@/components/auth/SignInButton";
import { eyebrow, formGhostButton, solidButton } from "@/components/home/parts";
import { deleteMyAccount, exportMyData } from "@/app/profile/actions";

type FormEvent = { preventDefault(): void };

export type ProfileStats = { notes: number; dialogues: number; thinkers: number; paths: number };

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300";
const input = `w-full min-h-11 px-3 rounded-[2px] border border-zinc-950/18 dark:border-stone-100/20 bg-stone-50/70 dark:bg-stone-900/70 font-sans text-[15px] text-zinc-950 dark:text-stone-100 placeholder:text-zinc-400 ${focusRing}`;
const label = "block font-sans text-[13px] font-medium text-zinc-700 dark:text-stone-300 mb-1.5";
const note = "font-sans text-sm leading-relaxed text-zinc-600 dark:text-stone-400";

/** Clerk errors carry a readable message in errors[0]; anything else gets a generic one. */
function clerkMessage(err: unknown): string {
  const first = (err as { errors?: { longMessage?: string; message?: string }[] })?.errors?.[0];
  return first?.longMessage || first?.message || "Something went wrong. Please try again.";
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-14 border-t border-zinc-950/10 pt-8 dark:border-stone-100/12">
      <h2 id={id} className="m-0 font-serif text-[clamp(1.45rem,2vw,1.8rem)] font-medium italic leading-tight text-zinc-950 dark:text-stone-100">
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Status({ msg }: { msg: { ok: boolean; text: string } | null }) {
  if (!msg) return null;
  return (
    <p role={msg.ok ? "status" : "alert"} className={`m-0 font-sans text-sm ${msg.ok ? "text-emerald-800 dark:text-emerald-400" : "text-red-700 dark:text-red-400"}`}>
      {msg.text}
    </p>
  );
}

export default function ProfileClient({ stats }: { stats: ProfileStats | null }) {
  if (!stats) {
    return (
      <div className="page-container py-[clamp(3rem,7vw,6rem)]">
        <div className="mx-auto max-w-measure">
          <p className={`m-0 ${eyebrow}`}>Profile</p>
          <h1 className="mt-4 mb-0 font-serif text-[clamp(2.3rem,5vw,3.75rem)] font-medium italic leading-[1.05] tracking-[-0.02em] text-zinc-950 dark:text-stone-100">
            Your profile
          </h1>
          <p className="mt-5 mb-0 max-w-[48ch] font-serif text-[clamp(17px,1.35vw,20px)] leading-[1.55] text-zinc-700 dark:text-stone-300">
            Sign in to keep notes, track the thinkers and paths you have read, and talk with a philosopher.
          </p>
          <SignInButton className={`${solidButton} mt-8 cursor-pointer border-0`}>Sign in</SignInButton>
        </div>
      </div>
    );
  }
  return <Profile stats={stats} />;
}

function Profile({ stats }: { stats: ProfileStats }) {
  const { isLoaded, user } = useUser();
  const { signOut } = useClerk();

  if (!isLoaded || !user) {
    return <div className="page-container min-h-page" aria-busy="true" />;
  }

  const email = user.primaryEmailAddress?.emailAddress ?? "";
  const name = user.fullName || user.username || email;
  const since = user.createdAt?.toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  const tiles = [
    { n: stats.notes, one: "note", many: "notes", href: "/my-notes" },
    { n: stats.thinkers, one: "thinker opened", many: "thinkers opened", href: "/philosophers" },
    { n: stats.dialogues, one: "dialogue", many: "dialogues", href: "/dialogue" },
    { n: stats.paths, one: "path completed", many: "paths completed", href: "/paths" },
  ];

  return (
    <div className="page-container py-[clamp(3rem,7vw,6rem)]">
      <div className="mx-auto max-w-measure">
        <p className={`m-0 ${eyebrow}`}>Profile</p>

        <header className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Avatar />
          <div className="min-w-0 flex-1">
            <h1 className="m-0 break-words font-serif text-[clamp(2.1rem,4.5vw,3.4rem)] font-medium italic leading-[1.05] tracking-[-0.02em] text-zinc-950 dark:text-stone-100">
              {name}
            </h1>
            <p className={`mt-2 mb-0 ${note}`}>
              {email}
              {since && <> · Reading since {since}</>}
            </p>
          </div>
        </header>

        <ul className="m-0 mt-10 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-4">
          {tiles.map((s) => (
            <li key={s.href}>
              <Link
                href={s.href}
                className={`block h-full rounded-[4px] border border-zinc-950/8 bg-stone-50/78 p-4 no-underline transition-colors hover:border-zinc-950/20 dark:border-stone-100/10 dark:bg-stone-900/78 dark:hover:border-stone-100/25 ${focusRing}`}
              >
                <span className="block font-serif text-[2rem] leading-none text-zinc-950 dark:text-stone-100">{s.n}</span>
                <span className="mt-2 block font-sans text-[13px] text-zinc-600 dark:text-stone-400">{s.n === 1 ? s.one : s.many}</span>
              </Link>
            </li>
          ))}
        </ul>

        <Section id="year" title="Your year in philosophy">
          <p className={`m-0 ${note}`}>The books you finished, the eras you travelled through and the thinker you kept coming back to.</p>
          <Link href="/profile/year" className={`${formGhostButton} mt-5`}>
            Look back on your year
          </Link>
        </Section>

        <Section id="details" title="Your details">
          <DetailsForm />
        </Section>

        <Section id="signin" title="Signing in">
          <SignInInfo />
        </Section>

        <Section id="data" title="Your data">
          <p className={`m-0 ${note}`}>
            Download everything we keep for your account (your details, notes, dialogues, highlights and reading progress) as a
            JSON file. What we collect and why is in the <Link href="/privacy" className="underline underline-offset-4">privacy policy</Link>.
          </p>
          <ExportButton />
        </Section>

        <Section id="session" title="Sign out">
          <p className={`m-0 ${note}`}>Your notes, highlights and progress stay with your account and are cleared from this browser.</p>
          <button type="button" onClick={() => signOut({ redirectUrl: "/" })} className={`${formGhostButton} mt-5 cursor-pointer`}>
            Sign out
          </button>
        </Section>

        <Section id="delete" title="Delete your account">
          <DeleteAccount />
        </Section>
      </div>
    </div>
  );
}

function Avatar() {
  const { user } = useUser();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!user) return null;

  async function upload(file: File | null) {
    if (!user) return;
    setMsg(null);
    if (file && file.size > MAX_IMAGE_BYTES) return setMsg({ ok: false, text: "That picture is over 10 MB." });
    setBusy(true);
    try {
      await user.setProfileImage({ file });
      await user.reload();
    } catch (err) {
      setMsg({ ok: false, text: clerkMessage(err) });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="flex flex-col items-start gap-1.5">
      {/* eslint-disable-next-line @next/next/no-img-element -- Clerk's image host, already in the CSP; next/image would need it in remotePatterns. */}
      <img
        src={user.imageUrl}
        alt=""
        width={88}
        height={88}
        className={`size-[88px] rounded-full object-cover shadow-[0_0_0_1px_rgba(9,9,11,0.12)] ${busy ? "opacity-50" : ""}`}
      />
      <div className="flex gap-3 font-sans text-[13px]">
        <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className={`min-h-11 cursor-pointer bg-transparent border-0 p-0 text-zinc-700 underline underline-offset-4 dark:text-stone-300 ${focusRing}`}>
          Change photo
        </button>
        {user.hasImage && (
          <button type="button" disabled={busy} onClick={() => upload(null)} className={`min-h-11 cursor-pointer bg-transparent border-0 p-0 text-zinc-500 underline underline-offset-4 dark:text-stone-400 ${focusRing}`}>
            Remove
          </button>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => upload(e.target.files?.[0] ?? null)} />
      <Status msg={msg} />
    </div>
  );
}

function DetailsForm() {
  const { user } = useUser();
  const [first, setFirst] = useState(user?.firstName ?? "");
  const [last, setLast] = useState(user?.lastName ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!user) return null;

  const changed = first.trim() !== (user.firstName ?? "") || last.trim() !== (user.lastName ?? "");

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setMsg(null);
    try {
      await user.update({ firstName: first.trim(), lastName: last.trim() });
      setMsg({ ok: true, text: "Saved." });
    } catch (err) {
      setMsg({ ok: false, text: clerkMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="first" className={label}>First name</label>
        <input id="first" className={input} value={first} maxLength={100} autoComplete="given-name" onChange={(e) => setFirst(e.target.value)} />
      </div>
      <div>
        <label htmlFor="last" className={label}>Last name</label>
        <input id="last" className={input} value={last} maxLength={100} autoComplete="family-name" onChange={(e) => setLast(e.target.value)} />
      </div>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button type="submit" disabled={!changed || busy} className={`${solidButton} cursor-pointer border-0 disabled:cursor-default disabled:opacity-40`}>
          {busy ? "Saving…" : "Save"}
        </button>
        <Status msg={msg} />
      </div>
    </form>
  );
}

const PROVIDERS: Record<string, string> = { google: "Google", github: "GitHub", apple: "Apple", facebook: "Facebook", microsoft: "Microsoft", discord: "Discord" };

function SignInInfo() {
  const { user } = useUser();
  if (!user) return null;
  const email = user.primaryEmailAddress?.emailAddress;
  const linked = user.externalAccounts.map((a) => PROVIDERS[a.provider] ?? a.provider);

  return (
    <div className="grid gap-5">
      <dl className="m-0 grid gap-3 font-sans text-[15px]">
        <div className="flex flex-wrap gap-x-3">
          <dt className="w-36 text-zinc-500 dark:text-stone-400">Email</dt>
          <dd className="m-0 text-zinc-950 dark:text-stone-100">{email}</dd>
        </div>
        {linked.length > 0 && (
          <div className="flex flex-wrap gap-x-3">
            <dt className="w-36 text-zinc-500 dark:text-stone-400">Signs in with</dt>
            <dd className="m-0 text-zinc-950 dark:text-stone-100">{linked.join(", ")}</dd>
          </div>
        )}
      </dl>
      {user.passwordEnabled ? <PasswordForm /> : null}
    </div>
  );
}

function PasswordForm() {
  const { user } = useUser();
  const { session } = useSession();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const currentRef = useRef("");
  const reverifyError = useRef<string | null>(null);
  // When the session is old Clerk wants the user to confirm who they are again. Instead of Clerk's own
  // dialog, the current password they just typed does that.
  const updatePassword = useReverification(
    (p: { currentPassword: string; newPassword: string }) => user?.updatePassword({ ...p, signOutOfOtherSessions: true }),
    {
      onNeedsReverification: async ({ complete, cancel, level }) => {
        reverifyError.current = null;
        try {
          const started = await session?.startVerification({ level: level ?? "first_factor" });
          if (started?.status === "needs_first_factor") {
            const done = await session?.attemptFirstFactorVerification({ strategy: "password", password: currentRef.current });
            if (done?.status === "complete") return complete();
          }
          reverifyError.current = "We couldn’t confirm it’s you. Sign out, sign in again, then change your password.";
        } catch (err) {
          reverifyError.current = clerkMessage(err);
        }
        cancel();
      },
    },
  );

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    currentRef.current = current;
    try {
      await updatePassword({ currentPassword: current, newPassword: next });
      setCurrent("");
      setNext("");
      setMsg({ ok: true, text: "Password changed. Other devices have been signed out." });
    } catch (err) {
      setMsg({ ok: false, text: isReverificationCancelledError(err) ? (reverifyError.current ?? clerkMessage(err)) : clerkMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
      <p className="m-0 font-sans text-[15px] font-medium text-zinc-950 dark:text-stone-100 sm:col-span-2">Change password</p>
      <div>
        <label htmlFor="pw-current" className={label}>Current password</label>
        <input id="pw-current" type="password" className={input} value={current} autoComplete="current-password" onChange={(e) => setCurrent(e.target.value)} />
      </div>
      <div>
        <label htmlFor="pw-new" className={label}>New password</label>
        <input id="pw-new" type="password" className={input} value={next} minLength={15} autoComplete="new-password" aria-describedby="pw-new-hint" onChange={(e) => setNext(e.target.value)} />
        <p id="pw-new-hint" className="mt-1.5 mb-0 font-sans text-[13px] text-zinc-500 dark:text-stone-400">At least 15 characters.</p>
      </div>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button type="submit" disabled={!current || next.length < 15 || busy} className={`${formGhostButton} cursor-pointer disabled:cursor-default disabled:opacity-40`}>
          {busy ? "Changing…" : "Change password"}
        </button>
        <Status msg={msg} />
      </div>
    </form>
  );
}

function ExportButton() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function download() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await exportMyData();
      if (!res.ok) return setMsg({ ok: false, text: res.error });
      const url = URL.createObjectURL(new Blob([res.json], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `nousophia-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setMsg({ ok: false, text: "The download failed. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-5 flex flex-wrap items-center gap-4">
      <button type="button" onClick={download} disabled={busy} className={`${formGhostButton} cursor-pointer disabled:opacity-50`}>
        {busy ? "Preparing…" : "Download your data"}
      </button>
      <Status msg={msg} />
    </div>
  );
}

function DeleteAccount() {
  const { signOut } = useClerk();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function remove(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await deleteMyAccount(typed).catch(() => ({ ok: false as const, error: "Something went wrong. Please try again." }));
    if (!res.ok) {
      setBusy(false);
      return setMsg({ ok: false, text: res.error });
    }
    // The session belongs to a user that no longer exists; clearing it can fail, so go home either way.
    await signOut({ redirectUrl: "/" }).catch(() => router.push("/"));
  }

  return (
    <div>
      <p className={`m-0 ${note}`}>
        This deletes your account and everything tied to it: your notes, dialogues and reading progress. It
        can&rsquo;t be undone. You may want to download your data first.
      </p>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`mt-5 inline-flex min-h-[46px] cursor-pointer items-center rounded-[2px] border border-red-700/40 bg-transparent px-4 font-sans text-sm text-red-700 transition-colors hover:bg-red-700/5 dark:border-red-400/40 dark:text-red-400 ${focusRing}`}
        >
          Delete my account…
        </button>
      ) : (
        <form onSubmit={remove} className="mt-5 rounded-[4px] border border-red-700/30 p-4 dark:border-red-400/30">
          <label htmlFor="confirm-delete" className={label}>
            Type <strong>delete</strong> to confirm
          </label>
          <input id="confirm-delete" className={input} value={typed} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={(e) => setTyped(e.target.value)} autoFocus />
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={typed.trim().toLowerCase() !== "delete" || busy}
              className={`inline-flex min-h-[46px] cursor-pointer items-center rounded-[2px] border-0 bg-red-700 px-5 font-sans text-sm font-medium text-white transition-colors hover:bg-red-800 disabled:cursor-default disabled:opacity-40 ${focusRing}`}
            >
              {busy ? "Deleting…" : "Delete my account for good"}
            </button>
            <button type="button" onClick={() => { setOpen(false); setTyped(""); setMsg(null); }} className={`${formGhostButton} cursor-pointer`}>
              Cancel
            </button>
          </div>
          <div className="mt-3"><Status msg={msg} /></div>
        </form>
      )}
    </div>
  );
}
