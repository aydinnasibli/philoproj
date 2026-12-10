import { notFound } from "next/navigation";
import PathForm from "@/components/admin/PathForm";
import { AdminContainer, PageHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/admin/auth";
import { EMPTY_PATH } from "@/lib/admin/defaults";
import { getPathForEdit, getPhilosopherOptions, getSchoolOptions } from "@/lib/admin/queries";
import { isUuid } from "@/lib/server-utils";

export default async function EditPath({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const isNew = id === "new";
  if (!isNew && !isUuid(id)) notFound();

  const [initial, philosophers, schools] = await Promise.all([
    isNew ? EMPTY_PATH : getPathForEdit(id),
    getPhilosopherOptions(),
    getSchoolOptions(),
  ]);
  if (!initial) notFound();

  return (
    <AdminContainer>
      <PageHeader title={isNew ? "New learning path" : initial.title} />
      <PathForm key={initial.id ?? "new"} initial={initial} philosophers={philosophers} schools={schools} />
    </AdminContainer>
  );
}
