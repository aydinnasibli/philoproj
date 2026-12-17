"use client";

import { useState } from "react";
import { deleteEra, saveEra } from "@/app/admin/actions";
import { slugify, type EraInput } from "@/lib/admin/schemas";
import { DeleteButton, FormBar, numOrNull, numToText, useSave } from "./form-kit";
import { Field, Section, TextArea, TextInput } from "./ui";


export default function EraForm({ initial }: { initial: EraInput }) {
  const [form, setForm] = useState({
    ...initial,
    startYear: numToText(initial.startYear),
    endYear: numToText(initial.endYear),
  });
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const isNew = !initial.id;
  const { save, pending, error, saved } = useSave({ action: saveEra, editHref: (id) => `/admin/eras/${id}` });

  return (
    <form
      className="grid gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        save({ ...form, startYear: numOrNull(form.startYear), endYear: numOrNull(form.endYear) }, isNew);
      }}
    >
      <Section title="Era">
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
          <Field label="Slug" htmlFor="slug">
            <TextInput
              id="slug"
              required
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setForm((f) => ({ ...f, slug: e.target.value }));
              }}
            />
          </Field>
          <Field label="Tradition" htmlFor="tradition" hint="Western, Chinese, Indian… Eras of one tradition follow each other in time.">
            <TextInput id="tradition" required value={form.tradition} onChange={(e) => setForm((f) => ({ ...f, tradition: e.target.value }))} />
          </Field>
          <div aria-hidden="true" className="hidden sm:block" />
          <Field label="Start year" htmlFor="start" hint="Use a minus sign for BC, e.g. -600">
            <TextInput id="start" inputMode="numeric" value={form.startYear} onChange={(e) => setForm((f) => ({ ...f, startYear: e.target.value }))} />
          </Field>
          <Field label="End year" htmlFor="end">
            <TextInput id="end" inputMode="numeric" value={form.endYear} onChange={(e) => setForm((f) => ({ ...f, endYear: e.target.value }))} />
          </Field>
        </div>
        <Field label="Description" htmlFor="description">
          <TextArea id="description" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
        </Field>
      </Section>

      <FormBar pending={pending} error={error} saved={saved}>
        {!isNew && (
          <DeleteButton
            label="Delete era"
            confirmText={`Delete "${form.title}"? Thinkers in this era are kept but will have no era.`}
            action={() => deleteEra(initial.id!)}
            afterHref="/admin/eras"
          />
        )}
      </FormBar>
    </form>
  );
}
