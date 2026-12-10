import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { listPaths } from "@/lib/admin/queries";
import { AdminContainer, ButtonLink, EmptyState, formatDate, PageHeader, StatusBadge, Table, tdClass } from "@/components/admin/ui";

export default async function AdminPaths() {
  await requireAdminPage();
  const rows = await listPaths();

  return (
    <AdminContainer>
      <PageHeader title="Learning paths" description={`${rows.length} total`} actions={<ButtonLink href="/admin/paths/new">New path</ButtonLink>} />
      {rows.length === 0 ? (
        <EmptyState>No learning paths yet.</EmptyState>
      ) : (
        <Table head={["Title", "Difficulty", "Steps", "Status", "Updated"]}>
          {rows.map((p) => (
            <tr key={p.id}>
              <td className={tdClass}>
                <Link href={`/admin/paths/${p.id}`} className="font-medium">
                  {p.title}
                </Link>
              </td>
              <td className={`${tdClass} capitalize`}>{p.difficulty}</td>
              <td className={tdClass}>{p.stepCount}</td>
              <td className={tdClass}>
                <StatusBadge status={p.status} />
              </td>
              <td className={tdClass}>{formatDate(p.updatedAt)}</td>
            </tr>
          ))}
        </Table>
      )}
    </AdminContainer>
  );
}
