import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { db, t } from "@/db";
import { deleteUserData } from "@/lib/user-data";
import { captureServerError } from "@/lib/posthog-server";

const MAX_WEBHOOK_BYTES = 65_536;

export async function POST(req: NextRequest) {
  const contentLength = req.headers.get("content-length");
  if (contentLength && parseInt(contentLength, 10) > MAX_WEBHOOK_BYTES) {
    return new Response("Payload too large", { status: 413 });
  }

  let evt: Awaited<ReturnType<typeof verifyWebhook>>;
  try {
    evt = await verifyWebhook(req);
  } catch (err) {
    await captureServerError(err, { context: "Clerk webhook verification failed" });
    return new Response("Invalid webhook", { status: 400 });
  }

  try {
    if (evt.type === "user.created" || evt.type === "user.updated") {
      const { id, email_addresses, primary_email_address_id, first_name, last_name, image_url, username } = evt.data;
      const email =
        email_addresses?.find((e) => e.id === primary_email_address_id)?.email_address ??
        email_addresses?.[0]?.email_address ??
        "";
      const values = {
        email,
        username: username ?? "",
        firstName: first_name ?? "",
        lastName: last_name ?? "",
        imageUrl: image_url ?? "",
      };
      await db
        .insert(t.users)
        .values({ id, ...values })
        .onConflictDoUpdate({ target: t.users.id, set: values });
    }

    if (evt.type === "user.deleted") {
      const { id } = evt.data;
      if (id) {
        await deleteUserData(id);
        await db.delete(t.users).where(eq(t.users.id, id));
      }
    }
  } catch (err) {
    await captureServerError(err, { context: "Clerk webhook DB operation failed", type: evt.type });
    return new Response("Internal server error", { status: 500 });
  }

  return new Response(null, { status: 200 });
}
