"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Bot,
  ExternalLink,
  Loader2,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ApiError, apiFetch } from "@/lib/api";
import { formatTaka } from "@/lib/utils";

interface RecommendedListing {
  id: string;
  title: string;
  price: number;
  condition: string;
  location: string;
  category?: string;
  image?: string;
}

interface AssistantTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendedListings?: RecommendedListing[];
  isError?: boolean;
}

interface AssistantApiPayload {
  reply: string;
  recommendedListings?: RecommendedListing[];
  suggestedPrompts?: string[];
  degraded?: boolean;
}

const INITIAL_PROMPTS = [
  "Show me featured pre-owned items",
  "How do I become a seller on Bodlo?",
  "How do payments & reviews work?",
];

export function BodloAssistantWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [suggestedPrompts, setSuggestedPrompts] =
    useState<string[]>(INITIAL_PROMPTS);
  const [messages, setMessages] = useState<AssistantTurn[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hi! I'm Bodlo Assistant. Ask me to find live pre-owned listings by budget, category, or location — or ask how buying, selling, Stripe checkout, and reviews work on Bodlo.",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      scrollRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading, open]);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userTurn: AssistantTurn = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const history = messages
      .filter((m) => m.id !== "welcome" && !m.isError)
      .slice(-8)
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));

    setMessages((prev) => [...prev, userTurn]);
    setInput("");
    setLoading(true);

    try {
      const res = await apiFetch<AssistantApiPayload>("/api/assistant/chat", {
        method: "POST",
        body: {
          message: trimmed,
          history,
        },
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: res.data?.reply || "Here is what I found on Bodlo.",
          recommendedListings: res.data?.recommendedListings ?? [],
        },
      ]);

      if (res.data?.suggestedPrompts && res.data.suggestedPrompts.length > 0) {
        setSuggestedPrompts(res.data.suggestedPrompts);
      }
    } catch (error) {
      if (error instanceof ApiError && error.data) {
        const fallback = error.data as Partial<AssistantApiPayload>;
        setMessages((prev) => [
          ...prev,
          {
            id: `assistant-fallback-${Date.now()}`,
            role: "assistant",
            content:
              fallback.reply ||
              error.message ||
              "Bodlo Assistant is temporarily unavailable.",
            recommendedListings: fallback.recommendedListings ?? [],
            isError: true,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `assistant-err-${Date.now()}`,
            role: "assistant",
            content:
              error instanceof Error
                ? error.message
                : "Could not reach Bodlo Assistant right now. Please try again.",
            isError: true,
          },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="mb-3 flex h-[32rem] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-foreground px-4 py-3 text-background">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-background/15">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold leading-tight">
                    Bodlo Assistant
                  </h2>
                  <p className="text-[11px] opacity-80">
                    Grounded in live Bodlo listings
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Bodlo Assistant"
                className="rounded-lg p-1 hover:bg-background/15 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {messages.map((turn) => (
                <div
                  key={turn.id}
                  className={`flex flex-col ${turn.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap ${
                      turn.role === "user"
                        ? "bg-foreground text-background"
                        : turn.isError
                          ? "border border-destructive/40 bg-destructive/5 text-foreground"
                          : "bg-muted text-foreground"
                    }`}
                  >
                    {turn.isError && (
                      <span className="mb-1 flex items-center gap-1 font-semibold text-destructive">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Service Notice
                      </span>
                    )}
                    {turn.content}
                  </div>

                  {/* Grounded Listing Cards */}
                  {turn.recommendedListings &&
                    turn.recommendedListings.length > 0 && (
                      <div className="mt-2 w-[92%] space-y-1.5">
                        {turn.recommendedListings.map((item) => (
                          <Link
                            key={item.id}
                            href={`/listings/${item.id}`}
                            onClick={() => setOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg border bg-card p-2 hover:bg-muted/60 transition-colors"
                          >
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.title}
                                className="h-10 w-10 shrink-0 rounded-md object-cover"
                              />
                            ) : (
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold">
                                B
                              </span>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {formatTaka(item.price)} • {item.condition} •{" "}
                                {item.location}
                              </p>
                            </div>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          </Link>
                        ))}
                      </div>
                    )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground w-fit">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Searching live Bodlo listings...
                </div>
              )}

              <div ref={scrollRef} />
            </div>

            {/* Suggested Prompts */}
            {suggestedPrompts.length > 0 && !loading && (
              <div className="flex gap-1.5 overflow-x-auto border-t bg-muted/20 px-3 py-2">
                {suggestedPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendPrompt(prompt)}
                    className="shrink-0 rounded-full border bg-background px-2.5 py-1 text-[11px] hover:bg-muted transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t p-2.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Bodlo Assistant..."
                disabled={loading}
                className="h-9 flex-1 rounded-lg border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <Button
                type="submit"
                size="sm"
                disabled={loading || !input.trim()}
              >
                {loading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
              </Button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full bg-foreground px-4 py-3 text-sm font-medium text-background shadow-lg hover:opacity-90 transition-all"
        aria-label="Toggle Bodlo Assistant"
      >
        {open ? (
          <X className="h-4 w-4" />
        ) : (
          <Bot className="h-4 w-4" />
        )}
        <span className="hidden sm:inline">Bodlo Assistant</span>
      </button>
    </div>
  );
}
