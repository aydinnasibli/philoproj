import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { listSchools } from "@/lib/admin/queries";
import { AdminContainer, ButtonLink, EmptyState, formatDate, PageHeader, StatusBadge, Table, tdClass } from "@/components/admin/ui";

export default async function AdminSchools() {
  await requireAdminPage();
  const rows = await listSchools();

  return (
    <AdminContainer>
      <PageHeader title="Schools" description={`${rows.length} total`} actions={<ButtonLink href="/admin/schools/new">New school</ButtonLink>} />
      {rows.length === 0 ? (
        <EmptyState>No schools yet.</EmptyState>
      ) : (
        <Table head={["Title", "Era", "Thinkers", "Status", "Updated"]}>
          {rows.map((s) => (
            <tr key={s.id}>
              <td className={tdClass}>
                <Link href={`/admin/schools/${s.id}`} className="font-medium">
                  {s.title}
                </Link>
              </td>
              <td className={tdClass}>{s.eraRange || "—"}</td>
              <td className={tdClass}>{s.memberCount}</td>
              <td className={tdClass}>
                <StatusBadge status={s.status} />
              </td>
              <td className={tdClass}>{formatDate(s.updatedAt)}</td>
            </tr>
          ))}
        </Table>
      )}
    </AdminContainer>
  );
}
