import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { listEras } from "@/lib/admin/queries";
import { AdminContainer, ButtonLink, EmptyState, formatYear, PageHeader, Table, tdClass } from "@/components/admin/ui";

export default async function AdminEras() {
  await requireAdminPage();
  const rows = await listEras();

  return (
    <AdminContainer>
      <PageHeader
        title="Eras"
        description="Eras group thinkers in time. They have no page of their own, so they're always live."
        actions={<ButtonLink href="/admin/eras/new">New era</ButtonLink>}
      />
      {rows.length === 0 ? (
        <EmptyState>No eras yet.</EmptyState>
      ) : (
        <Table head={["Title", "Tradition", "Years", "Thinkers"]}>
          {rows.map((e) => (
            <tr key={e.id}>
              <td className={tdClass}>
                <Link href={`/admin/eras/${e.id}`} className="font-medium">
                  {e.title}
                </Link>
              </td>
              <td className={tdClass}>{e.tradition}</td>
              <td className={tdClass}>
                {formatYear(e.startYear)} – {formatYear(e.endYear)}
              </td>
              <td className={tdClass}>{e.philosopherCount}</td>
            </tr>
          ))}
        </Table>
      )}
    </AdminContainer>
  );
}
