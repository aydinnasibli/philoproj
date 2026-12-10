import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { listPhilosophers } from "@/lib/admin/queries";
import { AdminContainer, ButtonLink, EmptyState, formatDate, formatYear, PageHeader, StatusBadge, Table, tdClass } from "@/components/admin/ui";

export default async function AdminThinkers() {
  await requireAdminPage();
  const rows = await listPhilosophers();

  return (
    <AdminContainer>
      <PageHeader title="Thinkers" description={`${rows.length} total`} actions={<ButtonLink href="/admin/thinkers/new">New thinker</ButtonLink>} />
      {rows.length === 0 ? (
        <EmptyState>No thinkers yet. Add an era first, then your first thinker.</EmptyState>
      ) : (
        <Table head={["Name", "Lifespan", "Era", "Status", "Updated"]}>
          {rows.map((p) => (
            <tr key={p.id}>
              <td className={tdClass}>
                <Link href={`/admin/thinkers/${p.id}`} className="font-medium">
                  {p.name}
                </Link>
              </td>
              <td className={tdClass}>
                {formatYear(p.birthYear)} – {formatYear(p.deathYear)}
              </td>
              <td className={tdClass}>{p.eraTitle ?? "—"}</td>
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
