"use client";

import { upload } from "@vercel/blob/client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition, type ReactNode } from "react";
import type { ActionResult } from "@/app/admin/actions";
import type { Option } from "@/lib/admin/queries";
import { mediaUrl, PORTRAIT_FOLDER } from "@/lib/media";
import { STRENGTHS } from "@/lib/admin/schemas";
import { buttonClass, Select, TextInput } from "./ui";

/* ── Number helpers: form state keeps strings, the action gets numbers ── */

export function numOrNull(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === "") return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : NaN;
}

export function numToText(value: number | null | undefined): string {
  return value === null || value === undefined ? "" : String(value);
}

/* ── Save / delete plumbing ── */

export function useSave<TInput>(opts: {
  action: (input: TInput) => Promise<ActionResult<{ id: string }>>;
  editHref: (id: string) => string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function save(input: TInput, isNew: boolean) {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const res = await opts.action(input);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSaved(true);
      if (isNew) router.replace(opts.editHref(res.data.id));
      else router.refresh();
    });
  }

  return { save, pending, error, saved, setError };
}

export function FormBar({
  pending,
  error,
  saved,
  children,
}: {
  pending: boolean;
  error: string | null;
  saved: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 -mx-4 mt-6 flex flex-wrap items-center gap-3 border-t border-zinc-200 bg-stone-50/95 px-4 py-3 backdrop-blur md:bottom-0 md:mx-0 md:rounded-sm md:border dark:border-stone-800 dark:bg-stone-950/95">
      <button type="submit" disabled={pending} className={buttonClass.primary}>
        {pending ? "Saving…" : "Save"}
      </button>
      {children}
      <p role="status" aria-live="polite" className="m-0 font-sans text-sm">
        {error ? (
          <span className="text-red-700 dark:text-red-400">{error}</span>
        ) : saved && !pending ? (
          <span className="text-emerald-700 dark:text-emerald-400">Saved.</span>
        ) : null}
      </p>
    </div>
  );
}

export function DeleteButton({
  label,
  confirmText,
  action,
  afterHref,
}: {
  label: string;
  confirmText: string;
  action: () => Promise<ActionResult>;
  afterHref: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <button
        type="button"
        disabled={pending}
        className={`${buttonClass.danger} md:ml-auto`}
        onClick={() => {
          if (!window.confirm(confirmText)) return;
          startTransition(async () => {
            const res = await action();
            if (!res.ok) setError(res.error);
            else router.replace(afterHref);
          });
        }}
      >
        {pending ? "Deleting…" : label}
      </button>
      {error && <span className="font-sans text-sm text-red-700 dark:text-red-400">{error}</span>}
    </>
  );
}

/* ── Lists ── */

function MoveButtons({ index, length, onMove }: { index: number; length: number; onMove: (from: number, to: number) => void }) {
  return (
    <span className="flex">
      <button
        type="button"
        aria-label="Move up"
        disabled={index === 0}
        onClick={() => onMove(index, index - 1)}
        className={`${buttonClass.ghost} min-w-10`}
      >
        ↑
      </button>
      <button
        type="button"
        aria-label="Move down"
        disabled={index === length - 1}
        onClick={() => onMove(index, index + 1)}
        className={`${buttonClass.ghost} min-w-10`}
      >
        ↓
      </button>
    </span>
  );
}

export function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Editable list of short strings (takeaways, core ideas, tags). */
export function StringList({
  values,
  onChange,
  placeholder,
  addLabel,
}: {
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  addLabel: string;
}) {
  return (
    <div className="grid gap-2">
      {values.map((value, i) => (
        <div key={i} className="flex items-center gap-2">
          <TextInput
            value={value}
            placeholder={placeholder}
            aria-label={`${addLabel.replace(/^Add /, "")} ${i + 1}`}
            onChange={(e) => onChange(values.map((v, j) => (j === i ? e.target.value : v)))}
          />
          <MoveButtons index={i} length={values.length} onMove={(a, b) => onChange(move(values, a, b))} />
          <button
            type="button"
            aria-label="Remove"
            onClick={() => onChange(values.filter((_, j) => j !== i))}
            className={`${buttonClass.ghost} min-w-10`}
          >
            ✕
          </button>
        </div>
      ))}
      <div>
        <button type="button" className={buttonClass.secondary} onClick={() => onChange([...values, ""])}>
          {addLabel}
        </button>
      </div>
    </div>
  );
}

/** Pick other items from a list (e.g. schools that influenced this one). */
export function OptionList({
  values,
  onChange,
  options,
  excludeId,
  addLabel,
}: {
  values: string[];
  onChange: (values: string[]) => void;
  options: Option[];
  excludeId?: string | null;
  addLabel: string;
}) {
  const available = options.filter((o) => o.id !== excludeId);
  return (
    <div className="grid gap-2">
      {values.map((value, i) => (
        <div key={i} className="flex items-center gap-2">
          <OptionSelect value={value} options={available} onChange={(v) => onChange(values.map((x, j) => (j === i ? v : x)))} />
          <button
            type="button"
            aria-label="Remove"
            onClick={() => onChange(values.filter((_, j) => j !== i))}
            className={`${buttonClass.ghost} min-w-10`}
          >
            ✕
          </button>
        </div>
      ))}
      <div>
        <button
          type="button"
          className={buttonClass.secondary}
          disabled={available.length === 0}
          onClick={() => onChange([...values, ""])}
        >
          {addLabel}
        </button>
      </div>
    </div>
  );
}

export function OptionSelect({
  value,
  options,
  onChange,
  placeholder = "Choose…",
}: {
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)} aria-label={placeholder}>
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.label}
          {o.draft ? " (draft)" : ""}
        </option>
      ))}
    </Select>
  );
}

export type Relation = { id: string; strength: (typeof STRENGTHS)[number] };

/** Thinker ↔ thinker relations with a strength. */
export function RelationList({
  values,
  onChange,
  options,
  excludeId,
  addLabel,
}: {
  values: Relation[];
  onChange: (values: Relation[]) => void;
  options: Option[];
  excludeId?: string | null;
  addLabel: string;
}) {
  const available = options.filter((o) => o.id !== excludeId);
  const update = (i: number, patch: Partial<Relation>) => onChange(values.map((v, j) => (j === i ? { ...v, ...patch } : v)));
  return (
    <div className="grid gap-2">
      {values.map((rel, i) => (
        <div key={i} className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[1fr_9rem_auto]">
          <OptionSelect value={rel.id} options={available} onChange={(id) => update(i, { id })} placeholder="Choose a thinker…" />
          <Select
            value={rel.strength}
            aria-label="Strength"
            className="col-start-1 sm:col-start-auto"
            onChange={(e) => update(i, { strength: e.target.value as Relation["strength"] })}
          >
            {STRENGTHS.map((s) => (
              <option key={s} value={s}>
                {s[0].toUpperCase() + s.slice(1)}
              </option>
            ))}
          </Select>
          <button
            type="button"
            aria-label="Remove"
            onClick={() => onChange(values.filter((_, j) => j !== i))}
            className={`${buttonClass.ghost} row-start-1 col-start-2 min-w-10 sm:row-start-auto sm:col-start-auto`}
          >
            ✕
          </button>
        </div>
      ))}
      <div>
        <button
          type="button"
          className={buttonClass.secondary}
          disabled={available.length === 0}
          onClick={() => onChange([...values, { id: "", strength: "strong" }])}
        >
          {addLabel}
        </button>
      </div>
    </div>
  );
}

export { MoveButtons };

/* ── Image upload (Vercel Blob) ── */

export function ImageUpload({ value, onChange, label }: { value: string; onChange: (url: string) => void; label: string }) {
  const inputId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(file: File) {
    setError(null);
    if (!file.type.startsWith("image/")) return setError("Please choose an image file.");
    if (file.size > 5 * 1024 * 1024) return setError("Image must be 5 MB or smaller.");
    setBusy(true);
    try {
      const safeName = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").slice(-80) || "portrait";
      // Private store: the file is served back through /media/<pathname>.
      const blob = await upload(`${PORTRAIT_FOLDER}/${safeName}`, file, {
        access: "private",
        handleUploadUrl: "/api/admin/upload",
        contentType: file.type,
      });
      onChange(mediaUrl(blob.pathname));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="relative size-24 shrink-0 overflow-hidden rounded-full border border-zinc-200 bg-zinc-100 dark:border-stone-800 dark:bg-stone-900">
        {value ? (
          <Image src={value} alt="" fill sizes="96px" className="object-cover" />
        ) : (
          <span className="flex size-full items-center justify-center font-sans text-xs text-zinc-500">No image</span>
        )}
      </div>
      <div className="grid gap-2">
        <input
          ref={fileRef}
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void onFile(file);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <label htmlFor={inputId} className={`${buttonClass.secondary} ${busy ? "pointer-events-none opacity-50" : ""}`}>
            {busy ? "Uploading…" : value ? `Replace ${label}` : `Upload ${label}`}
          </label>
          {value && (
            <button type="button" className={buttonClass.ghost} onClick={() => onChange("")}>
              Remove
            </button>
          )}
        </div>
        <p className="m-0 font-sans text-xs text-zinc-500 dark:text-stone-400">JPG, PNG, WebP or AVIF, up to 5 MB. Square works best.</p>
        {error && <p className="m-0 font-sans text-sm text-red-700 dark:text-red-400">{error}</p>}
      </div>
    </div>
  );
}
