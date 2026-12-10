import { notFound } from "next/navigation";
import EraForm from "@/components/admin/EraForm";
import { AdminContainer, PageHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/admin/auth";
import { EMPTY_ERA } from "@/lib/admin/defaults";
import { getEraForEdit } from "@/lib/admin/queries";
import { isUuid } from "@/lib/server-utils";

export default async function EditEra({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const isNew = id === "new";
  if (!isNew && !isUuid(id)) notFound();

  const initial = isNew ? EMPTY_ERA : await getEraForEdit(id);
  if (!initial) notFound();

  return (
    <AdminContainer>
      <PageHeader title={isNew ? "New era" : initial.title} />
      <EraForm key={initial.id ?? "new"} initial={initial} />
    </AdminContainer>
  );
}
