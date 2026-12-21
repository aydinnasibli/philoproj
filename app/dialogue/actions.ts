"use server";

import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db, t } from "@/db";
import { type ActionResult, checkRateLimit, DAY, HOUR, limited, MINUTE, readLimit } from "@/lib/rateLimit";
import { isUuid, requireUser } from "@/lib/server-utils";

/* ── Serialisable types shared with client ── */
export type MessageData = {
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: number;
};

export type ConversationData = {
  id: string;
  philosopherSlug: string;
  philosopherName: string;
  messages: MessageData[];
  createdAt: number;
  updatedAt: number;
};

export type ConversationListItem = {
  id: string;
  philosopherSlug: string;
  philosopherName: string;
  messageCount: number;
  updatedAt: number;
};

export async function getConversations(): Promise<ConversationListItem[]> {
  const userId = await requireUser();
  await readLimit(userId, "conversations");
  const c = t.conversations;
  const rows = await db
    .select({
      id: c.id,
      philosopherSlug: c.philosopherSlug,
      philosopherName: c.philosopherName,
      updatedAt: c.updatedAt,
      messageCount: sql<number>`(select count(*)::int from ${t.conversationMessages} where ${t.conversationMessages}.conversation_id = ${t.conversations}.id)`,
    })
    .from(c)
    .where(eq(c.userId, userId))
    .orderBy(desc(c.updatedAt))
    .limit(50);

  return rows.map((r) => ({ ...r, updatedAt: r.updatedAt.getTime() }));
}

export async function getConversation(id: string): Promise<ConversationData | null> {
  if (!isUuid(id)) throw new Error("Invalid conversation ID");
  const userId = await requireUser();
  await readLimit(userId, "conversation");

  const [conversation] = await db
    .select()
    .from(t.conversations)
    .where(and(eq(t.conversations.id, id), eq(t.conversations.userId, userId)))
    .limit(1);
  if (!conversation) return null;

  const messages = await db
    .select({
      role: t.conversationMessages.role,
      content: t.conversationMessages.content,
      createdAt: t.conversationMessages.createdAt,
    })
    .from(t.conversationMessages)
    .where(eq(t.conversationMessages.conversationId, id))
    .orderBy(asc(t.conversationMessages.id));

  return {
    id: conversation.id,
    philosopherSlug: conversation.philosopherSlug,
    philosopherName: conversation.philosopherName,
    messages: messages.map((m) => ({ ...m, createdAt: m.createdAt.getTime() })),
    createdAt: conversation.createdAt.getTime(),
    updatedAt: conversation.updatedAt.getTime(),
  };
}

export async function createConversation(philosopherSlug: string, philosopherName: string): Promise<ActionResult<ConversationData>> {
  return limited(async () => {
    const userId = await requireUser();
    await checkRateLimit(`${userId}:createConversation`, 20, HOUR, {
      failOpen: true,
      message: "You have started 20 conversations this hour. Please continue one of them, or try again later.",
    });
    await checkRateLimit(`${userId}:createConversation:day`, 60, DAY, {
      failOpen: true,
      message: "You have started 60 conversations today. The philosophers will be here tomorrow.",
    });
    if (typeof philosopherSlug !== "string" || typeof philosopherName !== "string" || !philosopherSlug || !philosopherName) {
      throw new Error("Missing philosopher data");
    }
    if (philosopherSlug.length > 200 || philosopherName.length > 200) throw new Error("Invalid philosopher data");

    const [row] = await db
      .insert(t.conversations)
      .values({ userId, philosopherSlug, philosopherName })
      .returning();

    return {
      id: row.id,
      philosopherSlug: row.philosopherSlug,
      philosopherName: row.philosopherName,
      messages: [],
      createdAt: row.createdAt.getTime(),
      updatedAt: row.updatedAt.getTime(),
    };
  });
}

export async function deleteConversation(id: string): Promise<ActionResult> {
  if (!isUuid(id)) throw new Error("Invalid conversation ID");
  return limited(async () => {
    const userId = await requireUser();
    await checkRateLimit(`${userId}:deleteConversation`, 30, MINUTE, {
      failOpen: true,
      message: "That is a lot of deleting in a minute. Please wait a moment and try again.",
    });
    // Messages are removed by ON DELETE CASCADE.
    const deleted = await db
      .delete(t.conversations)
      .where(and(eq(t.conversations.id, id), eq(t.conversations.userId, userId)))
      .returning({ id: t.conversations.id });
    if (deleted.length === 0) throw new Error("Conversation not found");
  });
}
