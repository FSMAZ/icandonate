/** Encode a chat thread for URLs: listingId__otherUserId */
export function encodeThreadId(listingId: string, otherUserId: string) {
  return `${listingId}__${otherUserId}`;
}

export function decodeThreadId(threadId: string) {
  const idx = threadId.indexOf("__");
  if (idx <= 0) return null;
  return {
    listingId: threadId.slice(0, idx),
    otherUserId: threadId.slice(idx + 2),
  };
}

export function formatRelativeTime(iso: string | Date) {
  const date = typeof iso === "string" ? new Date(iso) : iso;
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}
