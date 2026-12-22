"use client";

import {
  ArrowLeft,
  BadgeCheck,
  ExternalLink,
  Loader2,
  MessageSquare,
  Package,
  Search,
  Send,
  X,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type SyntheticEvent,
} from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { listingsApi, messagesApi } from "@/lib/api";
import { formatBDT } from "@/lib/format";
import { getPusherClient } from "@/lib/pusher-client";
import { cn } from "@/lib/utils";
import type { Conversation, Message } from "@/types/marketplace";

function getInitials(name?: string): string {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/);
  return (
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`
      : name.slice(0, 2)
  ).toUpperCase();
}

function getRelativeTime(dateInput?: string | Date): string {
  if (!dateInput) return "";
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "";

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h`;

  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  return date.toLocaleDateString("en-BD", {
    month: "short",
    day: "numeric",
  });
}

function getDateSeparatorLabel(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "";

  const today = new Date();
  if (date.toDateString() === today.toDateString()) return "Today";

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  return date.toLocaleDateString("en-BD", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== today.getFullYear() ? "numeric" : undefined,
  });
}

function formatMessageTime(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-BD", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function getSenderId(msg: Message): string {
  return typeof msg.senderId === "object" && msg.senderId
    ? msg.senderId._id
    : String(msg.senderId);
}

function MessagesContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const currentUserId = user?._id || user?.id || "";

  const deepSellerId = searchParams.get("sellerId");
  const deepListingId = searchParams.get("listingId");

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [mobileShowThread, setMobileShowThread] = useState(
    Boolean(deepSellerId && deepListingId)
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const loadConversations = useCallback(async () => {
    try {
      const res = await messagesApi.getConversations();
      return res.data ?? [];
    } catch {
      return [];
    }
  }, []);

  // Load conversation list and handle deep-link from listing details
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
            setMobileShowThread(true);
            return;
          }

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
                  businessName: sellerObj?.businessName,
                },
              };
              setConversations((prev) => [synthetic, ...prev]);
              setActiveConv(synthetic);
              setMobileShowThread(true);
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

  // Fetch active thread messages & subscribe to Pusher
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

      const incomingSenderId = getSenderId(incoming);

      setMessages((prev) => {
        if (prev.some((m) => m._id === incoming._id)) return prev;
        // Replace a matching optimistic bubble if the echo arrives before the POST response
        if (incomingSenderId === currentUserId) {
          const tempIdx = prev.findIndex(
            (m) => m._id.startsWith("temp-") && m.text === incoming.text
          );
          if (tempIdx !== -1) {
            const copy = [...prev];
            copy[tempIdx] = incoming;
            return copy;
          }
        }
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

  // Smoothly auto-scroll to newest message
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, activeConv?.conversationId]);

  // Auto-grow composer textarea height up to 120px
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [draft]);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((conv) => {
      const participant = (
        conv.otherUser?.businessName ||
        conv.otherUser?.name ||
        ""
      ).toLowerCase();
      const listingTitle = (conv.listing?.title || "").toLowerCase();
      return participant.includes(q) || listingTitle.includes(q);
    });
  }, [conversations, searchQuery]);

  const handleSelectConversation = (conv: Conversation) => {
    setActiveConv(conv);
    setMobileShowThread(true);
  };

  const sendDraftMessage = async () => {
    const text = draft.trim();
    if (!text || !activeConv || sending || !currentUserId) return;

    const tempId = `temp-${Date.now()}`;
    const optimisticMsg: Message = {
      _id: tempId,
      conversationId: activeConv.conversationId,
      listingId: activeConv.listingId,
      senderId: currentUserId,
      receiverId: activeConv.otherUserId,
      text,
      createdAt: new Date().toISOString(),
    };

    setDraft("");
    setMessages((prev) => [...prev, optimisticMsg]);
    setConversations((prev) =>
      prev.map((c) =>
        c.conversationId === activeConv.conversationId
          ? {
              ...c,
              lastMessage: text,
              lastMessageAt: optimisticMsg.createdAt,
            }
          : c
      )
    );

    try {
      setSending(true);
      const res = await messagesApi.send({
        listingId: activeConv.listingId,
        receiverId: activeConv.otherUserId,
        text,
      });
      const saved = res.data;
      if (saved?._id) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === saved._id)) {
            return prev.filter((m) => m._id !== tempId);
          }
          return prev.map((m) => (m._id === tempId ? saved : m));
        });
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m._id !== tempId));
      setDraft(text);
      toast.error(
        err instanceof Error ? err.message : "Failed to send message"
      );
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleSubmit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendDraftMessage();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendDraftMessage();
    }
  };

  const otherPartyRole =
    activeConv?.otherUser?.businessName || activeConv?.otherUser?.isVerified
      ? "Seller"
      : user?.role === "seller"
        ? "Buyer"
        : "Seller";

  return (
    <div className="flex h-[calc(100svh-4rem)] w-full overflow-hidden bg-background">
      {/* Left Pane: Conversation List */}
      <aside
        className={cn(
          "flex w-full shrink-0 flex-col border-border bg-background md:w-80 md:border-r lg:w-[340px]",
          mobileShowThread ? "hidden md:flex" : "flex"
        )}
      >
        {/* Search Header */}
        <div className="shrink-0 border-b border-border p-3">
          <div className="relative flex items-center">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats or listings..."
              aria-label="Search conversations"
              className="h-9 w-full rounded-xl border border-border bg-muted/40 pl-9 pr-8 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:bg-background focus:ring-2 focus:ring-ring/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Conversations */}
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {loadingList ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 py-12 text-center">
              <div className="grid size-11 place-items-center rounded-2xl bg-muted text-muted-foreground">
                <MessageSquare className="size-5" />
              </div>
              <p className="mt-3 text-sm font-medium text-foreground">
                No conversations yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Browse listings and click Message Seller to start chatting.
              </p>
              <Link href="/listings" className="mt-4">
                <Button
                  size="sm"
                  className="bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-700"
                >
                  Browse Listings
                </Button>
              </Link>
            </div>
          ) : filteredConversations.length === 0 ? (
            <p className="px-4 py-10 text-center text-xs text-muted-foreground">
              No chats match &ldquo;{searchQuery}&rdquo;.
            </p>
          ) : (
            <div className="space-y-1">
              {filteredConversations.map((conv) => {
                const isSelected =
                  activeConv?.conversationId === conv.conversationId;
                const displayName =
                  conv.otherUser?.businessName ||
                  conv.otherUser?.name ||
                  "Bodlo User";
                const unread = conv.unreadCount ?? 0;

                return (
                  <button
                    key={
                      conv.conversationId ||
                      `${conv.listingId}-${conv.otherUserId}`
                    }
                    type="button"
                    onClick={() => handleSelectConversation(conv)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                      isSelected
                        ? "bg-foreground/[0.08] dark:bg-muted"
                        : "hover:bg-foreground/[0.05] dark:hover:bg-muted/60"
                    )}
                  >
                    {/* Avatar */}
                    {conv.otherUser?.profileImage ? (
                      <img
                        src={conv.otherUser.profileImage}
                        alt={displayName}
                        className="size-10 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="grid size-10 shrink-0 place-items-center rounded-full bg-emerald-700/15 text-xs font-semibold text-emerald-800 dark:bg-emerald-600/20 dark:text-emerald-300">
                        {getInitials(displayName)}
                      </div>
                    )}

                    {/* Info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {displayName}
                        </p>
                        <span className="shrink-0 text-[10px] text-muted-foreground">
                          {getRelativeTime(conv.lastMessageAt)}
                        </span>
                      </div>

                      {/* Linked Listing Snippet */}
                      <div className="mt-0.5 flex items-center gap-1.5">
                        {conv.listing?.images?.[0] ? (
                          <img
                            src={conv.listing.images[0]}
                            alt=""
                            className="size-3.5 shrink-0 rounded-[4px] object-cover"
                          />
                        ) : (
                          <Package className="size-3 shrink-0 text-muted-foreground" />
                        )}
                        <span className="truncate text-[11px] font-medium text-muted-foreground">
                          {conv.listing?.title || "Listing"}
                        </span>
                      </div>

                      {/* Last Message + Unread Badge */}
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p
                          className={cn(
                            "truncate text-xs",
                            unread > 0
                              ? "font-medium text-foreground"
                              : "text-muted-foreground"
                          )}
                        >
                          {conv.lastMessage || "Start the conversation..."}
                        </p>
                        {unread > 0 && (
                          <span className="grid h-4 min-w-4 shrink-0 place-items-center rounded-full bg-emerald-700 px-1 text-[10px] font-semibold text-white dark:bg-emerald-600">
                            {unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* Right Pane: Active Message Thread */}
      <section
        className={cn(
          "min-h-0 min-w-0 flex-1 flex-col bg-background",
          mobileShowThread ? "flex" : "hidden md:flex"
        )}
      >
        {!activeConv ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="grid size-14 place-items-center rounded-2xl bg-muted text-muted-foreground">
              <MessageSquare className="size-6" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-foreground">
              {conversations.length === 0
                ? "Start a conversation"
                : "Select a conversation"}
            </h2>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">
              {conversations.length === 0
                ? "Find a pre-owned item on Bodlo and chat directly with verified sellers in real time."
                : "Choose a chat from the sidebar to view messages and reply."}
            </p>
            {conversations.length === 0 && (
              <Link href="/listings" className="mt-5">
                <Button
                  size="sm"
                  className="bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-700"
                >
                  Browse Listings
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <>
            {/* Thread Header */}
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-3 py-2.5 sm:px-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  aria-label="Back to conversations"
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:hidden"
                >
                  <ArrowLeft className="size-4" />
                </button>

                {activeConv.otherUser?.profileImage ? (
                  <img
                    src={activeConv.otherUser.profileImage}
                    alt={activeConv.otherUser.name}
                    className="size-9 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-700/15 text-xs font-semibold text-emerald-800 dark:bg-emerald-600/20 dark:text-emerald-300">
                    {getInitials(
                      activeConv.otherUser?.businessName ||
                        activeConv.otherUser?.name
                    )}
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {activeConv.otherUser?.businessName ||
                        activeConv.otherUser?.name ||
                        "Bodlo User"}
                    </p>
                    {activeConv.otherUser?.isVerified && (
                      <BadgeCheck
                        aria-label="Verified"
                        className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                      />
                    )}
                    <span className="hidden rounded-full border border-border bg-muted/60 px-2 py-px text-[10px] font-medium text-muted-foreground sm:inline-flex">
                      {otherPartyRole}
                    </span>
                  </div>
                </div>
              </div>

              {/* Linked Listing Pill */}
              {activeConv.listing && (
                <Link
                  href={`/listings/${activeConv.listing._id}`}
                  className="flex max-w-[200px] shrink-0 items-center gap-2 rounded-xl border border-border bg-muted/40 p-1.5 pr-2.5 transition-colors hover:bg-muted sm:max-w-[260px]"
                >
                  {activeConv.listing.images?.[0] ? (
                    <img
                      src={activeConv.listing.images[0]}
                      alt={activeConv.listing.title}
                      className="size-7 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="grid size-7 shrink-0 place-items-center rounded-lg bg-background text-muted-foreground">
                      <Package className="size-3.5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-medium text-foreground">
                      {activeConv.listing.title}
                    </p>
                    {typeof activeConv.listing.price === "number" && (
                      <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                        {formatBDT(activeConv.listing.price)}
                      </p>
                    )}
                  </div>
                  <ExternalLink className="hidden size-3 shrink-0 text-muted-foreground sm:block" />
                </Link>
              )}
            </header>

            {/* Scrollable Message Thread */}
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
              {loadingMessages ? (
                <div className="flex h-full items-center justify-center">
                  <Loader2 className="size-5 animate-spin text-muted-foreground" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <p className="text-sm font-medium text-foreground">
                    No messages yet
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Send a message below to ask about condition, price, or
                    pickup details.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col">
                  {messages.map((msg, idx) => {
                    const senderId = getSenderId(msg);
                    const isMine = senderId === currentUserId;
                    const msgDate = new Date(msg.createdAt);
                    const dateKey = Number.isNaN(msgDate.getTime())
                      ? ""
                      : msgDate.toDateString();

                    const prevMsg = idx > 0 ? messages[idx - 1] : null;
                    const nextMsg =
                      idx < messages.length - 1 ? messages[idx + 1] : null;

                    const prevDateKey = prevMsg
                      ? new Date(prevMsg.createdAt).toDateString()
                      : "";
                    const nextDateKey = nextMsg
                      ? new Date(nextMsg.createdAt).toDateString()
                      : "";

                    const showDateSeparator = idx === 0 || dateKey !== prevDateKey;
                    const sameSenderAsPrev =
                      Boolean(prevMsg) &&
                      !showDateSeparator &&
                      getSenderId(prevMsg!) === senderId;
                    const sameSenderAsNext =
                      Boolean(nextMsg) &&
                      dateKey === nextDateKey &&
                      getSenderId(nextMsg!) === senderId;

                    const isTemp = msg._id.startsWith("temp-");

                    return (
                      <div key={msg._id} className="flex flex-col">
                        {showDateSeparator && (
                          <div className="my-3 flex items-center justify-center first:mt-0">
                            <span className="rounded-full border border-border bg-muted/60 px-3 py-0.5 text-[10px] font-medium text-muted-foreground">
                              {getDateSeparatorLabel(msg.createdAt)}
                            </span>
                          </div>
                        )}

                        <div
                          className={cn(
                            "flex flex-col",
                            isMine ? "items-end" : "items-start",
                            sameSenderAsPrev ? "mt-1" : "mt-3",
                            idx === 0 && !showDateSeparator && "mt-0"
                          )}
                        >
                          <div
                            className={cn(
                              "max-w-[78%] whitespace-pre-wrap break-words px-3.5 py-2 text-sm leading-relaxed sm:max-w-[68%]",
                              isMine
                                ? "rounded-2xl rounded-br-sm bg-emerald-700 text-white dark:bg-emerald-600"
                                : "rounded-2xl rounded-bl-sm bg-muted text-foreground",
                              isTemp && "opacity-75"
                            )}
                          >
                            {msg.text}
                          </div>

                          {!sameSenderAsNext && (
                            <span className="mt-1 px-1 text-[10px] text-muted-foreground">
                              {isTemp
                                ? "Sending..."
                                : formatMessageTime(msg.createdAt)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={endRef} />
                </div>
              )}
            </div>

            {/* Sticky Message Composer */}
            <form
              onSubmit={handleSubmit}
              className="shrink-0 border-t border-border bg-background px-3 py-2.5 sm:px-4 sm:py-3"
            >
              <div className="flex items-end gap-2">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Write a message... (Enter to send, Shift+Enter for new line)"
                  aria-label="Message text"
                  disabled={sending}
                  className="max-h-[120px] min-h-10 flex-1 resize-none rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-sm leading-5 text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:bg-background focus:ring-2 focus:ring-ring/20"
                />
                <Button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label="Send message"
                  className="h-10 w-10 shrink-0 rounded-xl bg-emerald-700 p-0 text-white hover:bg-emerald-800 disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-700"
                >
                  {sending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Send className="size-4" />
                  )}
                </Button>
              </div>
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
        <div className="flex h-[calc(100svh-4rem)] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}
