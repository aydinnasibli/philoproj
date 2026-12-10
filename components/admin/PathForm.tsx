"use client";

import { useState } from "react";
import { deletePath, savePath } from "@/app/admin/actions";
import type { Option } from "@/lib/admin/queries";
import { DIFFICULTIES, slugify, STEP_TYPES, type PathInput, type PathStepInput } from "@/lib/admin/schemas";
import { DeleteButton, FormBar, MoveButtons, move, numOrNull, numToText, OptionSelect, StringList, useSave } from "./form-kit";
import { buttonClass, Field, Section, Select, TextArea, TextInput } from "./ui";


const NEW_STEP: PathStepInput = {
  id: null,
  title: "",
  description: "",
  type: "philosopher",
  philosopherId: null,
  schoolId: null,
  readingContent: "",
};

const STEP_LABEL: Record<PathStepInput["type"], string> = {
  philosopher: "Thinker",
  school: "School",
  reading: "Reading",
};

export default function PathForm({
  initial,
  philosophers,
  schools,
}: {
  initial: PathInput;
  philosophers: Option[];
  schools: Option[];
}) {
  const [form, setForm] = useState({ ...initial, estimatedMinutes: numToText(initial.estimatedMinutes) });
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const isNew = !initial.id;
  const { save, pending, error, saved } = useSave({ action: savePath, editHref: (id) => `/admin/paths/${id}` });
  type FormState = typeof form;
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const updateStep = (i: number, patch: Partial<PathStepInput>) =>
    set(
      "steps",
      form.steps.map((s, j) => (j === i ? { ...s, ...patch } : s)),
    );

  return (
    <form
      className="grid gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        save(
          {
            ...form,
            estimatedMinutes: numOrNull(form.estimatedMinutes) ?? 0,
            tags: form.tags.map((x) => x.trim()).filter(Boolean),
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
          <Field label="Slug" htmlFor="slug" hint={`Page address: /paths/${form.slug || "…"}`}>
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
          <Field label="Difficulty" htmlFor="difficulty">
            <Select id="difficulty" value={form.difficulty} onChange={(e) => set("difficulty", e.target.value as FormState["difficulty"])}>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d[0].toUpperCase() + d.slice(1)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Estimated minutes" htmlFor="minutes">
            <TextInput id="minutes" inputMode="numeric" value={form.estimatedMinutes} onChange={(e) => set("estimatedMinutes", e.target.value)} />
          </Field>
        </div>
        <Field label="Description" htmlFor="description">
          <TextArea id="description" required value={form.description} onChange={(e) => set("description", e.target.value)} />
        </Field>
        <Field label="Tags">
          <StringList values={form.tags} onChange={(v) => set("tags", v)} addLabel="Add tag" />
        </Field>
      </Section>

      <Section
        title="Steps"
        description="Readers go through the steps in this order. Editing or reordering keeps their progress on existing steps."
      >
        {form.steps.map((step, i) => (
          <div key={step.id ?? `new-${i}`} className="grid gap-3 rounded-sm border border-zinc-200 p-3 dark:border-stone-800">
            <div className="flex items-center justify-between gap-2">
              <span className="font-sans text-sm font-semibold text-zinc-700 dark:text-stone-300">Step {i + 1}</span>
              <span className="flex items-center gap-1">
                <MoveButtons index={i} length={form.steps.length} onMove={(a, b) => set("steps", move(form.steps, a, b))} />
                <button
                  type="button"
                  className={buttonClass.ghost}
                  onClick={() => set("steps", form.steps.filter((_, j) => j !== i))}
                >
                  Remove
                </button>
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
              <Field label="Title" htmlFor={`step-${i}-title`}>
                <TextInput id={`step-${i}-title`} value={step.title} onChange={(e) => updateStep(i, { title: e.target.value })} />
              </Field>
              <Field label="Type" htmlFor={`step-${i}-type`}>
                <Select
                  id={`step-${i}-type`}
                  value={step.type}
                  onChange={(e) => updateStep(i, { type: e.target.value as PathStepInput["type"] })}
                >
                  {STEP_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {STEP_LABEL[type]}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label="Description" htmlFor={`step-${i}-desc`}>
              <TextArea id={`step-${i}-desc`} rows={2} value={step.description} onChange={(e) => updateStep(i, { description: e.target.value })} />
            </Field>
            {step.type === "philosopher" && (
              <Field label="Thinker">
                <OptionSelect
                  value={step.philosopherId ?? ""}
                  options={philosophers}
                  placeholder="Choose a thinker…"
                  onChange={(v) => updateStep(i, { philosopherId: v || null })}
                />
              </Field>
            )}
            {step.type === "school" && (
              <Field label="School">
                <OptionSelect
                  value={step.schoolId ?? ""}
                  options={schools}
                  placeholder="Choose a school…"
                  onChange={(v) => updateStep(i, { schoolId: v || null })}
                />
              </Field>
            )}
            {step.type === "reading" && (
              <Field label="Reading text" htmlFor={`step-${i}-reading`}>
                <TextArea
                  id={`step-${i}-reading`}
                  rows={8}
                  value={step.readingContent}
                  onChange={(e) => updateStep(i, { readingContent: e.target.value })}
                />
              </Field>
            )}
          </div>
        ))}
        <div>
          <button type="button" className={buttonClass.secondary} onClick={() => set("steps", [...form.steps, { ...NEW_STEP }])}>
            Add step
          </button>
        </div>
      </Section>

      <FormBar pending={pending} error={error} saved={saved}>
        {!isNew && form.slug && form.status === "published" && (
          <a href={`/paths/${form.slug}`} target="_blank" rel="noreferrer" className={buttonClass.ghost}>
            View on site ↗
          </a>
        )}
        {!isNew && (
          <DeleteButton
            label="Delete path"
            confirmText={`Delete "${form.title}"? Readers' progress on it is removed too. This can't be undone.`}
            action={() => deletePath(initial.id!)}
            afterHref="/admin/paths"
          />
        )}
      </FormBar>
    </form>
  );
}
