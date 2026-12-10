import { notFound } from "next/navigation";
import SchoolForm from "@/components/admin/SchoolForm";
import { AdminContainer, PageHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/admin/auth";
import { EMPTY_SCHOOL } from "@/lib/admin/defaults";
import { getPhilosopherOptions, getSchoolForEdit, getSchoolOptions } from "@/lib/admin/queries";
import { isUuid } from "@/lib/server-utils";

export default async function EditSchool({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const isNew = id === "new";
  if (!isNew && !isUuid(id)) notFound();

  const [initial, philosophers, schools] = await Promise.all([
    isNew ? EMPTY_SCHOOL : getSchoolForEdit(id),
    getPhilosopherOptions(),
    getSchoolOptions(),
  ]);
  if (!initial) notFound();

  return (
    <AdminContainer>
      <PageHeader title={isNew ? "New school" : initial.title} />
      <SchoolForm key={initial.id ?? "new"} initial={initial} philosophers={philosophers} schools={schools} />
    </AdminContainer>
  );
}
