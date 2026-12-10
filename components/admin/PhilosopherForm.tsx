"use client";

import { useState } from "react";
import { deletePhilosopher, savePhilosopher } from "@/app/admin/actions";
import type { Option } from "@/lib/admin/queries";
import { slugify, type PhilosopherInput } from "@/lib/admin/schemas";
import {
  DeleteButton,
  FormBar,
  ImageUpload,
  MoveButtons,
  move,
  numOrNull,
  numToText,
  RelationList,
  StringList,
  useSave,
  type Relation,
} from "./form-kit";
import { buttonClass, Field, Section, Select, TextArea, TextInput } from "./ui";

type Work = { title: string; year: string; synopsis: string };
type Source = PhilosopherInput["primarySources"][number];

type FormState = Omit<
  PhilosopherInput,
  "birthYear" | "deathYear" | "networkX" | "networkY" | "importantWorks" | "mentors" | "students" | "influencedBy" | "influenced"
> & {
  birthYear: string;
  deathYear: string;
  networkX: string;
  networkY: string;
  importantWorks: Work[];
  mentors: Relation[];
  students: Relation[];
  influencedBy: Relation[];
  influenced: Relation[];
};


function toState(p: PhilosopherInput): FormState {
  return {
    ...p,
    birthYear: numToText(p.birthYear),
    deathYear: numToText(p.deathYear),
    networkX: numToText(p.networkX),
    networkY: numToText(p.networkY),
    importantWorks: p.importantWorks.map((w) => ({ ...w, year: numToText(w.year) })),
  };
}

function toInput(s: FormState): PhilosopherInput {
  const rel = (list: Relation[]) => list.filter((r) => r.id);
  return {
    ...s,
    birthYear: numOrNull(s.birthYear),
    deathYear: numOrNull(s.deathYear),
    networkX: numOrNull(s.networkX) ?? 50,
    networkY: numOrNull(s.networkY) ?? 50,
    importantWorks: s.importantWorks.map((w) => ({ ...w, year: numOrNull(w.year) ?? 0 })),
    keyTakeaways: s.keyTakeaways.map((x) => x.trim()).filter(Boolean),
    mentors: rel(s.mentors),
    students: rel(s.students),
    influencedBy: rel(s.influencedBy),
    influenced: rel(s.influenced),
  };
}

export default function PhilosopherForm({
  initial,
  eras,
  philosophers,
}: {
  initial: PhilosopherInput;
  eras: Option[];
  philosophers: Option[];
}) {
  const [form, setForm] = useState<FormState>(() => toState(initial));
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const isNew = !initial.id;
  const { save, pending, error, saved } = useSave({
    action: savePhilosopher,
    editHref: (id) => `/admin/thinkers/${id}`,
  });

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <form
      className="grid gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        save(toInput(form), isNew);
      }}
    >
      <Section title="Basics">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="name">
            <TextInput
              id="name"
              required
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm((f) => ({ ...f, name, slug: slugTouched ? f.slug : slugify(name) }));
              }}
            />
          </Field>
          <Field label="Slug" htmlFor="slug" hint={`Page address: /philosophers/${form.slug || "…"}`}>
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
          <Field label="Era" htmlFor="era">
            <Select id="era" value={form.eraId ?? ""} onChange={(e) => set("eraId", e.target.value || null)}>
              <option value="">No era</option>
              {eras.map((era) => (
                <option key={era.id} value={era.id}>
                  {era.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Birth year" htmlFor="birth" hint="Use a minus sign for BC, e.g. -470">
            <TextInput id="birth" inputMode="numeric" value={form.birthYear} onChange={(e) => set("birthYear", e.target.value)} />
          </Field>
          <Field label="Death year" htmlFor="death">
            <TextInput id="death" inputMode="numeric" value={form.deathYear} onChange={(e) => set("deathYear", e.target.value)} />
          </Field>
          <Field label="Core branch" htmlFor="branch" hint="e.g. Ethics, Metaphysics">
            <TextInput id="branch" value={form.coreBranch} onChange={(e) => set("coreBranch", e.target.value)} />
          </Field>
          <Field label="Signature quote" htmlFor="quote">
            <TextInput id="quote" value={form.hookQuote} onChange={(e) => set("hookQuote", e.target.value)} />
          </Field>
        </div>
        <Field label="Portrait">
          <ImageUpload label="portrait" value={form.avatarUrl} onChange={(url) => set("avatarUrl", url)} />
        </Field>
      </Section>

      <Section title="Text">
        <Field label="Short summary" htmlFor="summary" hint="One or two sentences. Used in lists, panels and link previews.">
          <TextArea id="summary" rows={3} value={form.shortSummary} onChange={(e) => set("shortSummary", e.target.value)} />
        </Field>
        <Field label="Full biography" htmlFor="bio" hint="Separate paragraphs with an empty line.">
          <TextArea id="bio" rows={12} value={form.fullBiography} onChange={(e) => set("fullBiography", e.target.value)} />
        </Field>
        <Field label="Key takeaways">
          <StringList
            values={form.keyTakeaways}
            onChange={(v) => set("keyTakeaways", v)}
            addLabel="Add takeaway"
            placeholder="One idea per line"
          />
        </Field>
      </Section>

      <Section
        title="Connections"
        description="Each connection is stored once and shows on both thinkers. Adding a student here also lists this thinker as that student's teacher."
      >
        <Field label="Teachers">
          <RelationList values={form.mentors} onChange={(v) => set("mentors", v)} options={philosophers} excludeId={form.id} addLabel="Add teacher" />
        </Field>
        <Field label="Students">
          <RelationList values={form.students} onChange={(v) => set("students", v)} options={philosophers} excludeId={form.id} addLabel="Add student" />
        </Field>
        <Field label="Influenced by">
          <RelationList
            values={form.influencedBy}
            onChange={(v) => set("influencedBy", v)}
            options={philosophers}
            excludeId={form.id}
            addLabel="Add influence"
          />
        </Field>
        <Field label="Influenced">
          <RelationList
            values={form.influenced}
            onChange={(v) => set("influenced", v)}
            options={philosophers}
            excludeId={form.id}
            addLabel="Add influenced thinker"
          />
        </Field>
      </Section>

      <Section title="Important works">
        {form.importantWorks.map((work, i) => (
          <div key={i} className="grid gap-3 rounded-sm border border-zinc-200 p-3 dark:border-stone-800">
            <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
              <Field label="Title" htmlFor={`work-${i}-title`}>
                <TextInput
                  id={`work-${i}-title`}
                  value={work.title}
                  onChange={(e) =>
                    set(
                      "importantWorks",
                      form.importantWorks.map((w, j) => (j === i ? { ...w, title: e.target.value } : w)),
                    )
                  }
                />
              </Field>
              <Field label="Year" htmlFor={`work-${i}-year`}>
                <TextInput
                  id={`work-${i}-year`}
                  inputMode="numeric"
                  value={work.year}
                  onChange={(e) =>
                    set(
                      "importantWorks",
                      form.importantWorks.map((w, j) => (j === i ? { ...w, year: e.target.value } : w)),
                    )
                  }
                />
              </Field>
            </div>
            <Field label="Synopsis" htmlFor={`work-${i}-synopsis`}>
              <TextArea
                id={`work-${i}-synopsis`}
                rows={3}
                value={work.synopsis}
                onChange={(e) =>
                  set(
                    "importantWorks",
                    form.importantWorks.map((w, j) => (j === i ? { ...w, synopsis: e.target.value } : w)),
                  )
                }
              />
            </Field>
            <div className="flex items-center gap-2">
              <MoveButtons
                index={i}
                length={form.importantWorks.length}
                onMove={(a, b) => set("importantWorks", move(form.importantWorks, a, b))}
              />
              <button
                type="button"
                className={buttonClass.ghost}
                onClick={() => set("importantWorks", form.importantWorks.filter((_, j) => j !== i))}
              >
                Remove work
              </button>
            </div>
          </div>
        ))}
        <div>
          <button
            type="button"
            className={buttonClass.secondary}
            onClick={() => set("importantWorks", [...form.importantWorks, { title: "", year: "", synopsis: "" }])}
          >
            Add work
          </button>
        </div>
      </Section>

      <Section title="Primary sources" description="Public-domain texts readers can open, e.g. Project Gutenberg or Perseus.">
        {form.primarySources.map((source, i) => {
          const update = (patch: Partial<Source>) =>
            set(
              "primarySources",
              form.primarySources.map((s, j) => (j === i ? { ...s, ...patch } : s)),
            );
          return (
            <div key={i} className="grid gap-3 rounded-sm border border-zinc-200 p-3 dark:border-stone-800">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Title" htmlFor={`src-${i}-title`}>
                  <TextInput id={`src-${i}-title`} value={source.title} onChange={(e) => update({ title: e.target.value })} />
                </Field>
                <Field label="Link" htmlFor={`src-${i}-url`}>
                  <TextInput
                    id={`src-${i}-url`}
                    type="url"
                    placeholder="https://"
                    value={source.url}
                    onChange={(e) => update({ url: e.target.value })}
                  />
                </Field>
              </div>
              <Field label="Description" htmlFor={`src-${i}-desc`}>
                <TextArea id={`src-${i}-desc`} rows={2} value={source.description} onChange={(e) => update({ description: e.target.value })} />
              </Field>
              <Field label="Featured excerpt (optional)" htmlFor={`src-${i}-excerpt`}>
                <TextArea id={`src-${i}-excerpt`} rows={3} value={source.excerpt} onChange={(e) => update({ excerpt: e.target.value })} />
              </Field>
              <div className="flex items-center gap-2">
                <MoveButtons
                  index={i}
                  length={form.primarySources.length}
                  onMove={(a, b) => set("primarySources", move(form.primarySources, a, b))}
                />
                <button
                  type="button"
                  className={buttonClass.ghost}
                  onClick={() => set("primarySources", form.primarySources.filter((_, j) => j !== i))}
                >
                  Remove source
                </button>
              </div>
            </div>
          );
        })}
        <div>
          <button
            type="button"
            className={buttonClass.secondary}
            onClick={() => set("primarySources", [...form.primarySources, { title: "", url: "", description: "", excerpt: "" }])}
          >
            Add source
          </button>
        </div>
      </Section>

      <Section title="Network position" description="Where this thinker sits on the home network graph, in percent of the canvas.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="X (0–100, left → right)" htmlFor="nx">
            <TextInput id="nx" inputMode="decimal" value={form.networkX} onChange={(e) => set("networkX", e.target.value)} />
          </Field>
          <Field label="Y (0–100, top → bottom)" htmlFor="ny">
            <TextInput id="ny" inputMode="decimal" value={form.networkY} onChange={(e) => set("networkY", e.target.value)} />
          </Field>
        </div>
      </Section>

      <FormBar pending={pending} error={error} saved={saved}>
        {!isNew && form.slug && form.status === "published" && (
          <a href={`/philosophers/${form.slug}`} target="_blank" rel="noreferrer" className={buttonClass.ghost}>
            View on site ↗
          </a>
        )}
        {!isNew && (
          <DeleteButton
            label="Delete thinker"
            confirmText={`Delete "${form.name}"? This also removes their connections and school memberships. This can't be undone.`}
            action={() => deletePhilosopher(initial.id!)}
            afterHref="/admin/thinkers"
          />
        )}
      </FormBar>
    </form>
  );
}
