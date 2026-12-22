"use client";

import { Loader2, MessageSquare, Send } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type SyntheticEvent,
} from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { listingsApi, messagesApi } from "@/lib/api";
import { formatBDT, formatDate } from "@/lib/format";
import { getPusherClient } from "@/lib/pusher-client";
import { cn } from "@/lib/utils";
import type { Conversation, Message } from "@/types/marketplace";

function MessagesContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const currentUserId = user?._id || user?.id || "";

  const deepSellerId = searchParams.get("sellerId");
  const deepListingId = searchParams.get("listingId");

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(async () => {
    try {
      const res = await messagesApi.getConversations();
      return res.data ?? [];
    } catch {
      return [];
    }
  }, []);

  useEffect(() => {
    if (!currentUserId) return;
    let cancelled = false;
    setLoadingList(true);

    loadConversations()
      .then(async (convs) => {
        if (cancelled) return;
        setConversations(convs);

        if (deepSellerId && deepListingId && deepSellerId !== currentUserId) {
          const convId = `${[currentUserId, deepSellerId]
            .sort()
            .join("_")}_${deepListingId}`;
          const existing = convs.find(
            (c) =>
              c.conversationId === convId ||
              (c.listingId === deepListingId && c.otherUserId === deepSellerId)
          );
          if (existing) {
            setActiveConv(existing);
            return;
          }

          // Start a fresh synthetic conversation from listing info
          try {
            const listingRes = await listingsApi.getById(deepListingId);
            const listing = listingRes.data;
            const sellerObj =
              typeof listing.sellerId === "object" && listing.sellerId
                ? listing.sellerId
                : null;
            if (!cancelled) {
              const synthetic: Conversation = {
                conversationId: convId,
                channelName: `chat-${convId}`,
                listingId: listing._id,
                otherUserId: deepSellerId,
                lastMessage: "",
                lastMessageAt: new Date().toISOString(),
                lastSenderId: currentUserId,
                messageCount: 0,
                unreadCount: 0,
                listing: {
                  _id: listing._id,
                  title: listing.title,
                  images: listing.images,
                  price: listing.price,
                  status: listing.status,
                },
                otherUser: {
                  _id: deepSellerId,
                  name: sellerObj?.businessName || sellerObj?.name || "Seller",
                  profileImage: sellerObj?.profileImage || sellerObj?.image,
                  isVerified: sellerObj?.isVerified,
                },
              };
              setConversations((prev) => [synthetic, ...prev]);
              setActiveConv(synthetic);
            }
          } catch {
            if (!cancelled && convs.length > 0) setActiveConv(convs[0]);
          }
        } else if (convs.length > 0) {
          setActiveConv((prev) => prev ?? convs[0]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingList(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentUserId, deepSellerId, deepListingId, loadConversations]);

  // Load messages + subscribe to Pusher for the active conversation
  useEffect(() => {
    const convId = activeConv?.conversationId;
    if (!convId || !currentUserId) return;

    let cancelled = false;
    setLoadingMessages(true);

    messagesApi
      .getByConversationId(convId)
      .then((res) => {
        if (cancelled) return;
        setMessages(res.data ?? []);
        setConversations((prev) =>
          prev.map((c) =>
            c.conversationId === convId ? { ...c, unreadCount: 0 } : c
          )
        );
      })
      .catch(() => {
        if (!cancelled) setMessages([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingMessages(false);
      });

    const pusher = getPusherClient();
    const channelName = `chat-${convId}`;
    const channel = pusher ? pusher.subscribe(channelName) : null;

    const handleIncoming = (payload: { message?: Message } | Message) => {
      const incoming =
        "message" in payload && payload.message
          ? payload.message
          : (payload as Message);
      if (!incoming?._id) return;

      setMessages((prev) => {
        if (prev.some((m) => m._id === incoming._id)) return prev;
        return [...prev, incoming];
      });
      setConversations((prev) =>
        prev.map((c) =>
          c.conversationId === convId
            ? {
                ...c,
                lastMessage: incoming.text,
                lastMessageAt: incoming.createdAt,
              }
            : c
        )
      );
    };

    channel?.bind("new-message", handleIncoming);

    return () => {
      cancelled = true;
      channel?.unbind("new-message", handleIncoming);
      pusher?.unsubscribe(channelName);
    };
  }, [activeConv?.conversationId, currentUserId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activeConv || sending) return;

    try {
      setSending(true);
      const res = await messagesApi.send({
        listingId: activeConv.listingId,
        receiverId: activeConv.otherUserId,
        text,
      });
      setDraft("");
      const saved = res.data;
      if (saved?._id) {
        setMessages((prev) =>
          prev.some((m) => m._id === saved._id) ? prev : [...prev, saved]
        );
      }
      setConversations((prev) =>
        prev.map((c) =>
          c.conversationId === activeConv.conversationId
            ? { ...c, lastMessage: text, lastMessageAt: new Date().toISOString() }
            : c
        )
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to send message"
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid h-[calc(100svh-12.5rem)] min-h-[500px] grid-cols-1 overflow-hidden rounded-2xl border border-border bg-background md:grid-cols-12">
      {/* Conversations List */}
      <aside className="flex flex-col border-b border-border md:col-span-4 md:border-b-0 md:border-r">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold text-foreground">
            Conversations
          </h2>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loadingList ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              No conversations yet. Visit any listing and click{" "}
              <strong>Message Seller</strong> to start chatting.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {conversations.map((conv) => {
                const isSelected =
                  activeConv?.conversationId === conv.conversationId;
                return (
                  <button
                    key={conv.conversationId || `${conv.listingId}-${conv.otherUserId}`}
                    type="button"
                    onClick={() => setActiveConv(conv)}
                    className={cn(
                      "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50",
                      isSelected && "bg-muted"
                    )}
                  >
                    <div className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e8f3ee] text-xs font-semibold text-[#1b7a53] dark:bg-[#1b7a53]/25 dark:text-emerald-300">
                      {(conv.otherUser?.name || "U").charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-medium text-foreground">
                          {conv.otherUser?.businessName ||
                            conv.otherUser?.name ||
                            "Bodlo User"}
                        </p>
                        {(conv.unreadCount ?? 0) > 0 && (
                          <span className="rounded-full bg-[#1b7a53] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-[11px] font-medium text-muted-foreground">
                        {conv.listing?.title || "Listing"}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {conv.lastMessage || "Start the conversation..."}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* Active Chat Panel */}
      <section className="flex min-h-0 flex-col md:col-span-8">
        {!activeConv ? (
          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
            <MessageSquare className="size-8 text-muted-foreground" />
            <p className="mt-2 text-sm font-medium text-foreground">
              Select a conversation
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Real-time messaging powered by Pusher
            </p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {activeConv.otherUser?.businessName ||
                    activeConv.otherUser?.name ||
                    "Bodlo User"}
                </p>
                {activeConv.listing && (
                  <Link
                    href={`/listings/${activeConv.listing._id}`}
                    className="truncate text-xs text-muted-foreground hover:underline"
                  >
                    {activeConv.listing.title}
                    {typeof activeConv.listing.price === "number"
                      ? ` • ${formatBDT(activeConv.listing.price)}`
                      : ""}
                  </Link>
                )}
              </div>
            </div>

            {/* Message Feed */}
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {loadingMessages ? (
                <div className="flex h-32 items-center justify-center">
                  <Loader2 className="size-5 animate-spin text-muted-foreground" />
                </div>
              ) : messages.length === 0 ? (
                <p className="py-10 text-center text-xs text-muted-foreground">
                  No messages yet. Say hello to start negotiating!
                </p>
              ) : (
                messages.map((msg) => {
                  const senderId =
                    typeof msg.senderId === "object" && msg.senderId
                      ? msg.senderId._id
                      : String(msg.senderId);
                  const isMine = senderId === currentUserId;
                  return (
                    <div
                      key={msg._id}
                      className={cn(
                        "flex flex-col",
                        isMine ? "items-end" : "items-start"
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[78%] rounded-2xl px-3.5 py-2 text-sm",
                          isMine
                            ? "bg-[#1b7a53] text-white"
                            : "bg-muted text-foreground"
                        )}
                      >
                        {msg.text}
                      </div>
                      <span className="mt-1 px-1 text-[10px] text-muted-foreground">
                        {formatDate(msg.createdAt, true)}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => void handleSend(e)}
              className="flex items-center gap-2 border-t border-border p-3"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type your message..."
                disabled={sending}
                className="h-10 flex-1 rounded-xl border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <Button
                type="submit"
                disabled={sending || !draft.trim()}
                className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
              >
                {sending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
              </Button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}
