import { notFound } from "next/navigation";
import PhilosopherForm from "@/components/admin/PhilosopherForm";
import { AdminContainer, PageHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/admin/auth";
import { EMPTY_PHILOSOPHER } from "@/lib/admin/defaults";
import { getEraOptions, getPhilosopherForEdit, getPhilosopherOptions, getTextOptions } from "@/lib/admin/queries";
import { isUuid } from "@/lib/server-utils";

export default async function EditThinker({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const isNew = id === "new";
  if (!isNew && !isUuid(id)) notFound();

  const [initial, eras, philosophers, texts] = await Promise.all([
    isNew ? EMPTY_PHILOSOPHER : getPhilosopherForEdit(id),
    getEraOptions(),
    getPhilosopherOptions(),
    isNew ? [] : getTextOptions(id),
  ]);
  if (!initial) notFound();

  return (
    <AdminContainer>
      <PageHeader title={isNew ? "New thinker" : initial.name} />
      <PhilosopherForm key={initial.id ?? "new"} initial={initial} eras={eras} philosophers={philosophers} texts={texts} />
    </AdminContainer>
  );
}
