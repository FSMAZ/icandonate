"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { encodeThreadId, formatRelativeTime } from "@/lib/messages";

type Thread = {
  threadId: string;
  listingId: string;
  otherUserId: string;
  otherUserName: string;
  school: string;
  listingType: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
};

type ChatMessage = {
  id: string;
  content: string;
  senderId: string;
  receiverId: string;
  read: boolean;
  createdAt: string;
  pending?: boolean;
};

const POLL_MS = 5_000; // Near real-time polling. Swap for websockets/Pusher later if usage grows.

function MessagesInner() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const listingIdParam = searchParams.get("listingId");
  const userIdParam = searchParams.get("userId");

  const [threads, setThreads] = useState<Thread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [threadMeta, setThreadMeta] = useState<{
    otherUser: { id: string; name: string };
    school: string;
    listingId: string;
  } | null>(null);
  const [draft, setDraft] = useState("");
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);

  const selectedFromQuery = useMemo(() => {
    if (listingIdParam && userIdParam) {
      return encodeThreadId(listingIdParam, userIdParam);
    }
    return null;
  }, [listingIdParam, userIdParam]);

  const loadThreads = useCallback(async () => {
    try {
      const res = await fetch("/api/messages", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) return;
      setThreads(json.threads ?? []);
    } catch {
      // ignore
    } finally {
      setLoadingThreads(false);
    }
  }, []);

  const loadThread = useCallback(
    async (threadId: string, silent = false) => {
      try {
        const res = await fetch(
          `/api/messages/${encodeURIComponent(threadId)}`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (!res.ok) {
          if (!silent) setError(json.error ?? "Could not open thread");
          return;
        }
        setMessages((prev) => {
          const server: ChatMessage[] = json.messages ?? [];
          // Keep optimistic pending messages not yet on server
          const pending = prev.filter(
            (m) =>
              m.pending && !server.some((s) => s.content === m.content && s.senderId === m.senderId)
          );
          return [...server, ...pending];
        });
        setThreadMeta({
          otherUser: json.thread.otherUser,
          school: json.thread.school,
          listingId: json.thread.listingId,
        });
        setError("");
        loadThreads();
      } catch {
        if (!silent) setError("Could not open thread");
      }
    },
    [loadThreads]
  );

  useEffect(() => {
    loadThreads();
    const id = setInterval(loadThreads, POLL_MS);
    return () => clearInterval(id);
  }, [loadThreads]);

  useEffect(() => {
    if (selectedFromQuery) {
      setActiveThreadId(selectedFromQuery);
    } else if (!activeThreadId && threads.length > 0) {
      setActiveThreadId(threads[0].threadId);
    }
  }, [selectedFromQuery, threads, activeThreadId]);

  useEffect(() => {
    if (!activeThreadId) return;
    stickToBottomRef.current = true;
    loadThread(activeThreadId);

    const tick = () => {
      if (document.visibilityState === "visible") {
        loadThread(activeThreadId, true);
      }
    };

    const id = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [activeThreadId, loadThread]);

  useEffect(() => {
    if (!stickToBottomRef.current) return;
    const el = scrollRef.current;
    if (!el) return;
    // Scroll only the chat panel - never the page/footer via scrollIntoView.
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  function onChatScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    stickToBottomRef.current = distance < 100;
  }

  async function ensureSeedThread() {
    if (!listingIdParam || !userIdParam || !session?.user?.id) return;
    const threadId = encodeThreadId(listingIdParam, userIdParam);
    setActiveThreadId(threadId);
    setThreadMeta({
      otherUser: { id: userIdParam, name: "…" },
      school: "",
      listingId: listingIdParam,
    });
    await loadThread(threadId, true);
  }

  useEffect(() => {
    if (
      selectedFromQuery &&
      !threads.find((t) => t.threadId === selectedFromQuery)
    ) {
      ensureSeedThread();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFromQuery, threads.length]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || !threadMeta || !session?.user?.id) return;

    const content = draft.trim();
    const tempId = `temp-${Date.now()}`;
    const optimistic: ChatMessage = {
      id: tempId,
      content,
      senderId: session.user.id,
      receiverId: threadMeta.otherUser.id,
      read: false,
      createdAt: new Date().toISOString(),
      pending: true,
    };

    setDraft("");
    setSending(true);
    setError("");
    stickToBottomRef.current = true;
    setMessages((prev) => [...prev, optimistic]);

    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: threadMeta.listingId,
          receiverId: threadMeta.otherUser.id,
          content,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        setDraft(content);
        setError(json.error ?? "Failed to send");
        return;
      }

      const threadId = encodeThreadId(
        threadMeta.listingId,
        threadMeta.otherUser.id
      );
      setActiveThreadId(threadId);
      router.replace(
        `/messages?listingId=${threadMeta.listingId}&userId=${threadMeta.otherUser.id}`
      );
      await loadThread(threadId);
      await loadThreads();
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setDraft(content);
      setError("Failed to send");
    } finally {
      setSending(false);
    }
  }

  function selectThread(thread: Thread) {
    stickToBottomRef.current = true;
    setActiveThreadId(thread.threadId);
    router.replace(
      `/messages?listingId=${thread.listingId}&userId=${thread.otherUserId}`
    );
  }

  return (
    <main className="mx-auto flex h-[calc(100dvh-11rem)] max-w-5xl flex-col overflow-hidden px-4 py-4 sm:py-6">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-wall sm:text-3xl">
            Messages
          </h1>
          <p className="muted">Chat about book listings with neighbours.</p>
        </div>
      </div>

      <div className="panel flex min-h-0 flex-1 flex-col overflow-hidden !p-0 md:flex-row">
        <aside className="border-b border-border md:w-80 md:shrink-0 md:border-b-0 md:border-r">
          <div className="max-h-48 overflow-y-auto md:h-full md:max-h-none">
            {loadingThreads && (
              <p className="p-4 text-sm text-ink-soft">Loading threads…</p>
            )}
            {!loadingThreads && threads.length === 0 && !selectedFromQuery && (
              <p className="p-4 text-sm text-ink-muted">
                No chats yet. When someone contacts your listing, it will show
                here.
              </p>
            )}
            {selectedFromQuery &&
              !threads.find((t) => t.threadId === selectedFromQuery) && (
                <button
                  type="button"
                  className="w-full border-b border-border bg-sand px-4 py-3 text-left"
                  onClick={() => setActiveThreadId(selectedFromQuery)}
                >
                  <p className="font-medium text-ink">New conversation</p>
                  <p className="truncate text-xs text-ink-soft">
                    Start chatting…
                  </p>
                </button>
              )}
            {threads.map((thread) => {
              const active = thread.threadId === activeThreadId;
              return (
                <button
                  key={thread.threadId}
                  type="button"
                  onClick={() => selectThread(thread)}
                  className={`w-full border-b border-border px-4 py-3 text-left transition hover:bg-sand ${
                    active ? "bg-sand-deep" : "bg-surface"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-ink">
                      {thread.otherUserName}
                    </p>
                    {thread.unreadCount > 0 && (
                      <span className="rounded-full bg-danger px-1.5 text-[10px] font-bold text-white">
                        {thread.unreadCount}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-ink-soft">
                    {thread.school} · {thread.listingType}
                  </p>
                  <p className="mt-1 truncate text-sm text-ink-muted">
                    {thread.lastMessage}
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-soft">
                    {formatRelativeTime(thread.lastMessageAt)}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="flex min-h-[50vh] flex-1 flex-col">
          {!activeThreadId ? (
            <div className="flex flex-1 items-center justify-center p-6 muted">
              Select a conversation
            </div>
          ) : (
            <>
              <div className="border-b border-border px-4 py-3">
                <p className="font-display text-lg font-semibold text-ink">
                  {threadMeta?.otherUser.name ?? "Chat"}
                </p>
                {threadMeta?.school && (
                  <p className="text-xs text-ink-soft">{threadMeta.school}</p>
                )}
              </div>

              <div
                ref={scrollRef}
                onScroll={onChatScroll}
                className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
              >
                {messages.length === 0 && (
                  <p className="text-center text-sm text-ink-soft">
                    No messages yet. Say hello.
                  </p>
                )}
                {messages.map((msg) => {
                  const mine = msg.senderId === session?.user?.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${mine ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${
                          mine
                            ? "rounded-br-md bg-wall text-sand"
                            : "rounded-bl-md bg-sand-deep text-ink"
                        } ${msg.pending ? "opacity-70" : ""}`}
                      >
                        <p className="whitespace-pre-wrap break-words">
                          {msg.content}
                        </p>
                        <p
                          className={`mt-1 text-[10px] ${
                            mine ? "text-sand/70" : "text-ink-soft"
                          }`}
                        >
                          {msg.pending
                            ? "Sending…"
                            : formatRelativeTime(msg.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {error && (
                <p className="px-4 pb-2 error-text" role="alert">
                  {error}
                </p>
              )}

              <form
                onSubmit={sendMessage}
                className="flex gap-2 border-t border-border p-3"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  className="input !py-2.5"
                  placeholder="Type a message…"
                  maxLength={2000}
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="btn-primary shrink-0 !min-h-11 !px-4"
                >
                  {sending ? "…" : "Send"}
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<main className="page muted">Loading messages…</main>}>
      <MessagesInner />
    </Suspense>
  );
}
