"use client";

import { useState } from "react";
import { deleteSchool, saveSchool } from "@/app/admin/actions";
import type { Option } from "@/lib/admin/queries";
import { slugify, type SchoolInput } from "@/lib/admin/schemas";
import { DeleteButton, FormBar, MoveButtons, move, numOrNull, numToText, OptionList, OptionSelect, StringList, useSave } from "./form-kit";
import { buttonClass, Field, Section, Select, TextArea, TextInput } from "./ui";


type FormState = Omit<SchoolInput, "startYear" | "networkX" | "networkY"> & {
  startYear: string;
  networkX: string;
  networkY: string;
};

export default function SchoolForm({
  initial,
  philosophers,
  schools,
}: {
  initial: SchoolInput;
  philosophers: Option[];
  schools: Option[];
}) {
  const [form, setForm] = useState<FormState>({
    ...initial,
    startYear: numToText(initial.startYear),
    networkX: numToText(initial.networkX),
    networkY: numToText(initial.networkY),
  });
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const isNew = !initial.id;
  const { save, pending, error, saved } = useSave({ action: saveSchool, editHref: (id) => `/admin/schools/${id}` });
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <form
      className="grid gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        save(
          {
            ...form,
            startYear: numOrNull(form.startYear),
            networkX: numOrNull(form.networkX),
            networkY: numOrNull(form.networkY),
            coreIdeas: form.coreIdeas.map((x) => x.trim()).filter(Boolean),
            members: form.members.filter((m) => m.philosopherId),
            influencedBy: form.influencedBy.filter(Boolean),
            influencedTo: form.influencedTo.filter(Boolean),
          },
          isNew,
        );
      }}
    >
      <Section title="Basics">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" htmlFor="title">
            <TextInput
              id="title"
              required
              value={form.title}
              onChange={(e) => {
                const title = e.target.value;
                setForm((f) => ({ ...f, title, slug: slugTouched ? f.slug : slugify(title) }));
              }}
            />
          </Field>
          <Field label="Slug" htmlFor="slug" hint={`Page address: /schools/${form.slug || "…"}`}>
            <TextInput
              id="slug"
              required
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", e.target.value);
              }}
            />
          </Field>
          <Field label="Status" htmlFor="status" hint="Drafts are only visible here in admin.">
            <Select id="status" value={form.status} onChange={(e) => set("status", e.target.value as FormState["status"])}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </Select>
          </Field>
          <Field label="Tagline" htmlFor="tagline" hint="Short label shown on the Lineage canvas.">
            <TextInput id="tagline" value={form.tagline} onChange={(e) => set("tagline", e.target.value)} />
          </Field>
          <Field label="Wikidata id" htmlFor="wikidata" hint="e.g. Q9312. Tells search engines exactly who or what this page is about.">
            <TextInput id="wikidata" value={form.wikidataId} onChange={(e) => set("wikidataId", e.target.value)} />
          </Field>
          <Field label="Wikipedia article" htmlFor="wikipedia" hint="English Wikipedia link.">
            <TextInput id="wikipedia" value={form.wikipediaUrl} onChange={(e) => set("wikipediaUrl", e.target.value)} />
          </Field>
          <Field label="Era range (display text)" htmlFor="range" hint="e.g. c. 470–399 BC">
            <TextInput id="range" value={form.eraRange} onChange={(e) => set("eraRange", e.target.value)} />
          </Field>
          <Field label="Start year" htmlFor="start" hint="Used for ordering. Minus sign for BC.">
            <TextInput id="start" inputMode="numeric" value={form.startYear} onChange={(e) => set("startYear", e.target.value)} />
          </Field>
        </div>
        <Field label="Description" htmlFor="description">
          <TextArea id="description" rows={8} value={form.description} onChange={(e) => set("description", e.target.value)} />
        </Field>
        <Field label="Core ideas">
          <StringList values={form.coreIdeas} onChange={(v) => set("coreIdeas", v)} addLabel="Add core idea" />
        </Field>
      </Section>

      <Section title="Thinkers" description="In display order. Key thinkers are highlighted on the Lineage canvas.">
        {form.members.map((m, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2">
            <div className="min-w-48 flex-1">
              <OptionSelect
                value={m.philosopherId}
                options={philosophers}
                placeholder="Choose a thinker…"
                onChange={(philosopherId) =>
                  set(
                    "members",
                    form.members.map((x, j) => (j === i ? { ...x, philosopherId } : x)),
                  )
                }
              />
            </div>
            <label className="flex min-h-10 items-center gap-2 font-sans text-sm text-zinc-800 dark:text-stone-200">
              <input
                type="checkbox"
                className="size-4"
                checked={m.isKeyThinker}
                onChange={(e) =>
                  set(
                    "members",
                    form.members.map((x, j) => (j === i ? { ...x, isKeyThinker: e.target.checked } : x)),
                  )
                }
              />
              Key thinker
            </label>
            <MoveButtons index={i} length={form.members.length} onMove={(a, b) => set("members", move(form.members, a, b))} />
            <button
              type="button"
              aria-label="Remove"
              className={`${buttonClass.ghost} min-w-10`}
              onClick={() => set("members", form.members.filter((_, j) => j !== i))}
            >
              ✕
            </button>
          </div>
        ))}
        <div>
          <button
            type="button"
            className={buttonClass.secondary}
            disabled={philosophers.length === 0}
            onClick={() => set("members", [...form.members, { philosopherId: "", isKeyThinker: false }])}
          >
            Add thinker
          </button>
        </div>
      </Section>

      <Section title="Lineage between schools">
        <Field label="Influenced by">
          <OptionList values={form.influencedBy} onChange={(v) => set("influencedBy", v)} options={schools} excludeId={form.id} addLabel="Add school" />
        </Field>
        <Field label="Gave rise to">
          <OptionList values={form.influencedTo} onChange={(v) => set("influencedTo", v)} options={schools} excludeId={form.id} addLabel="Add school" />
        </Field>
      </Section>

      <Section title="Canvas position (optional)" description="Position on the Lineage canvas, in percent. Leave empty to place automatically.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="X (0–100)" htmlFor="nx">
            <TextInput id="nx" inputMode="decimal" value={form.networkX} onChange={(e) => set("networkX", e.target.value)} />
          </Field>
          <Field label="Y (0–100)" htmlFor="ny">
            <TextInput id="ny" inputMode="decimal" value={form.networkY} onChange={(e) => set("networkY", e.target.value)} />
          </Field>
        </div>
      </Section>

      <FormBar pending={pending} error={error} saved={saved}>
        {!isNew && form.slug && form.status === "published" && (
          <a href={`/schools/${form.slug}`} target="_blank" rel="noreferrer" className={buttonClass.ghost}>
            View on site ↗
          </a>
        )}
        {!isNew && (
          <DeleteButton
            label="Delete school"
            confirmText={`Delete "${form.title}"? Its thinkers are kept. This can't be undone.`}
            action={() => deleteSchool(initial.id!)}
            afterHref="/admin/schools"
          />
        )}
      </FormBar>
    </form>
  );
}
