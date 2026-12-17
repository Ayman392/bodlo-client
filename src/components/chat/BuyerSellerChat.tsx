"use client";

import { Loader2, MessageSquare, Send } from "lucide-react";
import Pusher from "pusher-js";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import type { ChatMessageItem } from "@/types/marketplace";

interface BuyerSellerChatProps {
  listingId: string;
  sellerId: string;
  sellerName: string;
}

export function BuyerSellerChat({
  listingId,
  sellerId,
  sellerName,
}: BuyerSellerChatProps) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [channelName, setChannelName] = useState<string>("");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const isOwnListing = user?._id === sellerId;

  useEffect(() => {
    if (!user || isOwnListing) return;

    let cancelled = false;
    setLoading(true);

    apiFetch<{ channelName: string; messages: ChatMessageItem[] }>(
      `/api/messages/${listingId}/${sellerId}`,
      { auth: true }
    )
      .then((res) => {
        if (!cancelled) {
          setMessages(res.data?.messages ?? []);
          setChannelName(res.data?.channelName ?? "");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(
            err instanceof Error ? err.message : "Failed to load chat history"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, isOwnListing, listingId, sellerId]);

  useEffect(() => {
    const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY;
    const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;

    if (!channelName || !pusherKey || !pusherCluster) return;

    const pusher = new Pusher(pusherKey, {
      cluster: pusherCluster,
    });

    const channel = pusher.subscribe(channelName);
    channel.bind(
      "new-message",
      (payload: { message?: ChatMessageItem }) => {
        const incoming = payload?.message;
        if (!incoming) return;
        setMessages((prev) =>
          prev.some((m) => m._id === incoming._id) ? prev : [...prev, incoming]
        );
      }
    );

    return () => {
      channel.unbind_all();
      pusher.unsubscribe(channelName);
      pusher.disconnect();
    };
  }, [channelName]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !user) return;

    try {
      setSending(true);
      const res = await apiFetch<ChatMessageItem>("/api/messages", {
        method: "POST",
        auth: true,
        body: {
          listingId,
          receiverId: sellerId,
          text: trimmed,
        },
      });
      setText("");
      if (res.data) {
        setMessages((prev) =>
          prev.some((m) => m._id === res.data._id) ? prev : [...prev, res.data]
        );
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to send message"
      );
    } finally {
      setSending(false);
    }
  };

  if (!user) {
    return (
      <div className="rounded-xl border bg-muted/30 p-4 text-sm text-muted-foreground">
        Sign in to message <strong>{sellerName}</strong> in real time.
      </div>
    );
  }

  if (isOwnListing) {
    return (
      <div className="rounded-xl border bg-muted/30 p-4 text-sm text-muted-foreground">
        This is your own listing. Buyer messages will appear in your Seller
        Dashboard.
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card">
      <div className="flex items-center gap-2 border-b px-4 py-3">
        <MessageSquare className="h-4 w-4" />
        <h3 className="text-sm font-semibold">Chat with {sellerName}</h3>
      </div>

      <div className="h-64 overflow-y-auto p-4 space-y-2.5">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : messages.length === 0 ? (
          <p className="py-12 text-center text-xs text-muted-foreground">
            No messages yet. Ask the seller about condition, pickup, or shipping!
          </p>
        ) : (
          messages.map((msg) => {
            const senderIdStr =
              typeof msg.senderId === "object" && msg.senderId
                ? msg.senderId._id
                : msg.senderId;
            const isMine = senderIdStr === user._id;
            return (
              <div
                key={msg._id}
                className={`flex ${isMine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${
                    isMine
                      ? "bg-foreground text-background"
                      : "bg-muted text-foreground"
                  }`}
                >
                  <p>{msg.text}</p>
                  <span className="mt-1 block text-[10px] opacity-70">
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="flex gap-2 border-t p-3">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a message..."
          className="h-9 flex-1 rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <Button type="submit" size="sm" disabled={sending || !text.trim()}>
          {sending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </form>
    </div>
  );
}

export const ListingChatWidget = BuyerSellerChat;
export default BuyerSellerChat;
