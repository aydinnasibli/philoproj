"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import Image from "next/image";
import SignInButton from "@/components/auth/SignInButton";
import type { PhilosopherListItem } from "@/lib/types";
import type { ConversationListItem, MessageData } from "@/app/dialogue/actions";
import {
  getConversation,
  createConversation,
  deleteConversation,
} from "@/app/dialogue/actions";
import PhilosopherSelector from "./PhilosopherSelector";
import ChatThread from "./ChatThread";
import ChatInput from "./ChatInput";

export default function DialogueClient({
  isAuthenticated,
  initialConversations,
  philosophers,
  startWith,
  startQuestion,
}: {
  isAuthenticated: boolean;
  initialConversations: ConversationListItem[];
  philosophers: PhilosopherListItem[];
  /** Slug of a thinker to start a new dialogue with (from /dialogue?with=<slug>). */
  startWith?: string;
  /** A question typed on the thinker page; it waits in the input until the reader sends it. */
  startQuestion?: string;
}) {
  const [conversations, setConversations] = useState(initialConversations);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageData[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [selectedPhilosopher, setSelectedPhilosopher] = useState<{
    slug: string;
    name: string;
    avatarUrl: string;
  } | null>(() => {
    const p = startWith ? philosophers.find((x) => x.slug === startWith) : undefined;
    return p ? { slug: p.slug, name: p.name, avatarUrl: p.avatarUrl } : null;
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Tracks the in-flight streaming request so it can be cancelled when the user
  // switches/clears the conversation or the component unmounts.
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => () => abortRef.current?.abort(), []);
  // Only the latest conversation request may update the screen (switching fast could show the wrong chat).
  const loadSeqRef = useRef(0);

  const selectConversation = useCallback(async (id: string) => {
    abortRef.current?.abort();
    const seq = ++loadSeqRef.current;
    setIsStreaming(false);
    setLoadingConversation(true);
    setError(null);
    try {
      const conv = await getConversation(id);
      if (seq !== loadSeqRef.current) return;
      if (conv) {
        setSelectedId(conv.id);
        setMessages(conv.messages);
        setSelectedPhilosopher({
          slug: conv.philosopherSlug,
          name: conv.philosopherName,
          avatarUrl:
            philosophers.find((p) => p.slug === conv.philosopherSlug)?.avatarUrl ?? "",
        });
        setSidebarOpen(false);
      }
    } catch {
      if (seq === loadSeqRef.current) setError("Failed to load conversation");
    } finally {
      if (seq === loadSeqRef.current) setLoadingConversation(false);
    }
  }, [philosophers]);

  const startNewDialogue = useCallback(
    (philosopher: PhilosopherListItem) => {
      abortRef.current?.abort();
      loadSeqRef.current++; // drop any conversation still loading
      setLoadingConversation(false);
      setIsStreaming(false);
      setError(null);
      // Defer DB creation until the first message is actually sent, so picking a
      // philosopher and leaving doesn't persist an empty conversation.
      setSelectedId(null);
      setMessages([]);
      setSelectedPhilosopher({
        slug: philosopher.slug,
        name: philosopher.name,
        avatarUrl: philosopher.avatarUrl,
      });
      setSidebarOpen(false);
    },
    []
  );

  const handleNewDialogue = useCallback(() => {
    abortRef.current?.abort();
    loadSeqRef.current++; // drop any conversation still loading
    setLoadingConversation(false);
    setIsStreaming(false);
    setSelectedId(null);
    setMessages([]);
    setSelectedPhilosopher(null);
    setError(null);
    setSidebarOpen(false);
  }, []);

  const handleDeleteConversation = useCallback(
    async (id: string) => {
      try {
        const res = await deleteConversation(id);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setConversations((prev) => prev.filter((c) => c.id !== id));
        if (selectedId === id) {
          abortRef.current?.abort();
          setIsStreaming(false);
          setSelectedId(null);
          setMessages([]);
          setSelectedPhilosopher(null);
        }
      } catch {
        setError("Failed to delete conversation");
      }
    },
    [selectedId]
  );

  const handleSend = useCallback(
    async (content: string) => {
      if (!selectedPhilosopher || isStreaming) return;

      setError(null);

      // Create the conversation lazily on the first message (see #4) so empty
      // conversations are never persisted.
      let conversationId = selectedId;
      if (!conversationId) {
        try {
          const res = await createConversation(
            selectedPhilosopher.slug,
            selectedPhilosopher.name,
          );
          if (!res.ok) {
            setError(res.error);
            return;
          }
          const conv = res.data;
          conversationId = conv.id;
          setSelectedId(conv.id);
          setConversations((prev) => [
            {
              id: conv.id,
              philosopherSlug: selectedPhilosopher.slug,
              philosopherName: selectedPhilosopher.name,
              messageCount: 0,
              updatedAt: conv.updatedAt,
            },
            ...prev,
          ]);
        } catch {
          setError("Couldn’t start a new conversation. Please try again.");
          return;
        }
      }

      const userMessage: MessageData = {
        role: "user",
        content,
        createdAt: Date.now(),
      };
      const newMessages = [...messages, userMessage];
      setMessages(newMessages);
      setIsStreaming(true);

      // Add a placeholder for the assistant's response
      const assistantMessage: MessageData = {
        role: "assistant",
        content: "",
        createdAt: Date.now(),
      };
      setMessages([...newMessages, assistantMessage]);

      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;

      try {
        const res = await fetch("/api/dialogue", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            philosopherSlug: selectedPhilosopher.slug,
            content: content,
            conversationId,
          }),
          signal: ac.signal,
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: "Request failed" }));
          throw new Error(err.error || "Request failed");
        }

        const reader = res.body?.getReader();
        if (!reader) throw new Error("No response stream");

        const decoder = new TextDecoder();
        let assistantContent = "";
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed === "data: [DONE]") continue;
            if (!trimmed.startsWith("data: ")) continue;

            try {
              const parsed = JSON.parse(trimmed.slice(6));
              if (parsed.content) {
                assistantContent += parsed.content;
                setMessages((prev) => {
                  const updated = [...prev];
                  updated[updated.length - 1] = {
                    ...updated[updated.length - 1],
                    content: assistantContent,
                  };
                  return updated;
                });
              }
            } catch {
              // skip malformed
            }
          }
        }

        // Update conversation list
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversationId
              ? { ...c, messageCount: c.messageCount + 2, updatedAt: Date.now() }
              : c
          )
        );
      } catch (err) {
        // Intentional cancellation (unmount / conversation switch) — leave state as-is.
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Something went wrong");
        // Remove the empty assistant message on error
        setMessages(newMessages);
      } finally {
        // Only the request that still owns abortRef resets streaming state, so a
        // newer request that superseded this one isn't disrupted.
        if (abortRef.current === ac) {
          abortRef.current = null;
          setIsStreaming(false);
        }
      }
    },
    [selectedPhilosopher, selectedId, messages, isStreaming]
  );

  if (!isAuthenticated) {
    return (
      <div className="min-h-page page-container flex flex-col items-center py-[clamp(2.5rem,7vh,5rem)]">
        <h1 className="m-0 text-center font-serif text-[clamp(2.2rem,5vw,3.4rem)] font-medium italic leading-[1.05] text-zinc-950 dark:text-stone-100">
          Philosophical Dialogue
        </h1>
        <p className="mt-4 mb-0 max-w-[48ch] text-center font-serif text-[1.15rem] leading-[1.55] text-zinc-700 dark:text-stone-300">
          Put your own question to a philosopher and talk it through. AI writes the answers from what the thinker taught; they are not the thinker’s own words.
        </p>

        <section aria-labelledby="sample-title" className="mt-9 w-full max-w-[44rem] rounded-[4px] border border-zinc-950/8 bg-stone-50/85 p-[clamp(1.25rem,3vw,2rem)] dark:border-stone-100/10 dark:bg-stone-900/85">
          <h2 id="sample-title" className="m-0 font-cinzel text-[11px] uppercase tracking-[0.22em] text-zinc-600 dark:text-stone-400">
            An example, with Epictetus
          </h2>
          <p className="mt-5 mb-0 ml-auto w-fit max-w-[85%] rounded-2xl bg-zinc-900 px-5 py-3 font-sans text-[15px] leading-relaxed text-stone-100 dark:bg-stone-200 dark:text-zinc-900">
            I can’t stop worrying about what people at work think of me.
          </p>
          <div className="mt-4 max-w-[92%] rounded-2xl border border-stone-300 px-5 py-4 font-serif text-[1.1rem] leading-[1.6] text-zinc-900 dark:border-stone-700 dark:text-stone-100">
            <p className="m-0">
              Begin by sorting what is yours from what is not. Your judgements, your aims and what you choose to do are yours. Your reputation is not: it is made in other people’s minds, and you do not hold the key to them.
            </p>
            <p className="mt-3 mb-0">
              So long as you want what others control, you will be anxious, and you will be their servant. Ask instead whether you did your work honestly today. What would change for you, if that were the only question you had to answer?
            </p>
          </div>
        </section>

        <SignInButton className="mt-8 inline-flex min-h-11 items-center justify-center rounded-[2px] border-0 bg-zinc-950 px-6 font-cinzel text-[11px] uppercase tracking-[0.22em] text-stone-50 cursor-pointer transition-colors duration-150 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:bg-stone-100 dark:text-zinc-950 dark:hover:bg-stone-300 dark:focus-visible:outline-stone-300">
          Sign in to ask your own
        </SignInButton>
      </div>
    );
  }

  return (
    // Phones: fixed between the top bar and bottom menu (inside <main>'s padding the input ended up under the menu).
    <div className="flex max-md:fixed max-md:inset-x-0 max-md:top-(--mobile-header-h) max-md:bottom-(--mobile-nav-h) md:h-screen bg-stone-100 dark:bg-stone-900 overflow-hidden">
      {/* Mobile sidebar toggle */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="md:hidden fixed top-15 left-3 z-30 size-9 rounded-lg flex items-center justify-center bg-stone-200/90 dark:bg-stone-800/90 border border-stone-300 dark:border-stone-700 text-zinc-700 dark:text-zinc-400 cursor-pointer backdrop-blur-sm"
        title="Toggle conversations"
        aria-label="Toggle conversations"
        aria-expanded={sidebarOpen}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          aria-hidden="true"
          className="animate-fade-in md:hidden fixed inset-0 bg-black/30 z-30"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed md:static top-(--mobile-header-h) bottom-(--mobile-nav-h) left-0 z-40
          w-72 bg-stone-50 dark:bg-stone-900
          border-r border-stone-300 dark:border-stone-700
          flex flex-col
          transform md:transform-none transition-transform duration-200
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
        `}
      >
        {/* Sidebar header */}
        <div className="px-4 py-4 border-b border-stone-300 dark:border-stone-700 shrink-0">
          <h2 className="font-serif italic text-sm text-zinc-950 dark:text-stone-100 tracking-wide">
            Dialogues
          </h2>
          <button
            onClick={handleNewDialogue}
            className="mt-3 w-full py-2 text-xs font-cinzel tracking-widest cursor-pointer rounded-xs transition-[color,border-color,background] duration-150 border border-stone-300 dark:border-stone-700 text-zinc-700 dark:text-zinc-400 bg-transparent hover:bg-stone-200 dark:hover:bg-stone-800 hover:border-zinc-500 dark:hover:border-zinc-500"
          >
            + New Dialogue
          </button>
        </div>

        {/* Conversation list */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {conversations.length === 0 && (
            <p className="text-center text-xs text-stone-400 dark:text-stone-500 mt-8 px-4 font-sans leading-relaxed">
              No dialogues yet. Choose a philosopher to begin.
            </p>
          )}
          {conversations.map((conv) => (
            <div key={conv.id} className="group relative">
              <button
                onClick={() => selectConversation(conv.id)}
                className={`
                  w-full text-left px-3 py-2.5 rounded-sm cursor-pointer
                  transition-[background,color] duration-150 bg-transparent border-none
                  ${
                    selectedId === conv.id
                      ? "bg-stone-200 dark:bg-stone-800 text-zinc-900 dark:text-zinc-200"
                      : "text-zinc-700 dark:text-zinc-400 hover:bg-stone-200/60 dark:hover:bg-stone-800/60"
                  }
                `}
              >
                <div className="font-sans text-xs font-medium truncate">
                  {conv.philosopherName}
                </div>
                <div className="font-sans text-[10px] text-stone-400 dark:text-stone-500 mt-0.5">
                  {conv.messageCount} messages
                </div>
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteConversation(conv.id);
                }}
                title="Delete conversation"
                aria-label={`Delete conversation with ${conv.philosopherName}`}
                className="absolute right-2 top-1/2 -translate-y-1/2 size-6 rounded-sm flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-150 cursor-pointer bg-transparent border-none text-stone-400 dark:text-stone-500 hover:text-red-500 dark:hover:text-red-400"
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {loadingConversation ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="font-serif italic text-sm text-stone-400 dark:text-stone-500 animate-pulse">
              Loading conversation...
            </div>
          </div>
        ) : selectedPhilosopher ? (
          <>
            {/* Chat header */}
            <div
              className="animate-fade-down pl-16 pr-6 md:px-6 py-3 border-b border-stone-300 dark:border-stone-700 flex items-center gap-3 shrink-0 bg-stone-50 dark:bg-stone-900"
            >
              {selectedPhilosopher.avatarUrl && (
                <Image
                  src={selectedPhilosopher.avatarUrl}
                  alt={selectedPhilosopher.name}
                  width={32}
                  height={32}
                  className="size-8 rounded-full object-cover border border-stone-300 dark:border-stone-700"
                />
              )}
              <div>
                <div className="font-serif italic text-sm text-zinc-950 dark:text-stone-100">
                  Dialogue with {selectedPhilosopher.name}
                </div>
                <div className="font-sans text-[10px] text-stone-400 dark:text-stone-500 tracking-wide">
                  AI DIALOGUE
                </div>
              </div>
            </div>

            {/* Chat thread */}
            <ChatThread
              messages={messages}
              philosopherName={selectedPhilosopher.name}
              philosopherAvatar={selectedPhilosopher.avatarUrl}
              isStreaming={isStreaming}
            />

            {/* Error display */}
            {error && (
              <div className="animate-fade-in px-6 py-2 bg-red-50 dark:bg-red-950/30 border-t border-red-200 dark:border-red-900">
                <p className="font-sans text-xs text-red-600 dark:text-red-400">
                  {error}
                </p>
              </div>
            )}

            {/* Chat input */}
            <ChatInput
              onSend={handleSend}
              disabled={isStreaming}
              philosopherName={selectedPhilosopher.name}
              initialValue={selectedPhilosopher.slug === startWith ? startQuestion : undefined}
            />
          </>
        ) : (
          <PhilosopherSelector
            philosophers={philosophers}
            onSelect={startNewDialogue}
          />
        )}
      </div>
    </div>
  );
}
