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
import { useEffect, useRef, useState, type SyntheticEvent, type WheelEvent } from "react";
import { Button } from "@/components/ui/button";
import { ApiError, aiApi } from "@/lib/api";
import { formatBDT } from "@/lib/format";

interface RecommendedListing {
  _id?: string;
  id?: string;
  title: string;
  price: number;
  condition: string;
  location: string;
  categorySlug?: string;
  image?: string;
}

interface AssistantTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendedListings?: RecommendedListing[];
  isError?: boolean;
}

interface AssistantErrorPayload {
  reply?: string;
  recommendedListings?: RecommendedListing[];
}

const INITIAL_PROMPTS = [
  "Phones under ৳50,000 in Dhaka",
  "Study desks in Dhanmondi",
  "How do I become a verified seller?",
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
        "Hi! I'm Bodlo Assistant. Ask me to find live pre-owned listings in BDT by budget, category, or location — or ask how buying, selling, SSLCommerz checkout, and verified reviews work on Bodlo.",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);

  const handleChipsWheel = (e: WheelEvent<HTMLDivElement>) => {
    const el = chipsRef.current;
    if (!el) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    }
  };

  useEffect(() => {
    if (open) {
      scrollRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading, open]);

  useEffect(() => {
    const handleOpenAi = () => setOpen(true);
    window.addEventListener("bodlo:open-ai", handleOpenAi);
    return () => window.removeEventListener("bodlo:open-ai", handleOpenAi);
  }, []);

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
        role: (m.role === "assistant" ? "model" : "user") as "user" | "model",
        text: m.content,
      }));

    setMessages((prev) => [...prev, userTurn]);
    setInput("");
    setLoading(true);

    try {
      const res = await aiApi.chat({
        message: trimmed,
        history,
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
        const fallback = error.data as AssistantErrorPayload;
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

  const handleSubmit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end print:hidden">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="mb-3 flex h-[32rem] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-[#1b7a53]/25 bg-[#fbfdfb] shadow-2xl dark:border-[#1b7a53]/35 dark:bg-[#111e18]"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-[#1b7a53] px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold leading-tight">
                    Bodlo Assistant
                  </h2>
                  <p className="text-[11px] text-white/80">
                    Grounded in live Bodlo listings
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Bodlo Assistant"
                className="rounded-lg p-1 transition-colors hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto p-3.5 [scrollbar-width:thin] [scrollbar-color:rgba(27,122,83,0.28)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#1b7a53]/25 hover:[&::-webkit-scrollbar-thumb]:bg-[#1b7a53]/45 dark:[&::-webkit-scrollbar-thumb]:bg-emerald-400/25 dark:hover:[&::-webkit-scrollbar-thumb]:bg-emerald-400/45">
              {messages.map((turn) => (
                <div
                  key={turn.id}
                  className={`flex flex-col ${
                    turn.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                      turn.role === "user"
                        ? "rounded-br-sm bg-[#1b7a53] text-white"
                        : turn.isError
                          ? "rounded-bl-sm border border-rose-500/35 bg-rose-500/5 text-foreground"
                          : "rounded-bl-sm border border-[#1b7a53]/10 bg-[#f4f8f5] text-zinc-800 dark:border-[#1b7a53]/20 dark:bg-[#0b1410] dark:text-zinc-100"
                    }`}
                  >
                    {turn.isError && (
                      <span className="mb-1 flex items-center gap-1 font-semibold text-rose-600 dark:text-rose-400">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Service Notice
                      </span>
                    )}
                    {turn.content}
                  </div>

                  {/* Grounded Listing Mini-Cards */}
                  {turn.recommendedListings &&
                    turn.recommendedListings.length > 0 && (
                      <div className="mt-2 w-[92%] space-y-1.5">
                        {turn.recommendedListings.map((item) => {
                          const targetId = item._id || item.id || "";
                          return (
                            <Link
                              key={targetId}
                              href={`/listings/${targetId}`}
                              onClick={() => setOpen(false)}
                              className="flex items-center gap-2.5 rounded-xl border border-[#1b7a53]/15 bg-white p-2 transition-colors hover:border-[#1b7a53] hover:bg-[#e8f3ee]/50 dark:border-[#1b7a53]/25 dark:bg-[#0b1410] dark:hover:bg-[#1b7a53]/15"
                            >
                              {item.image ? (
                                <img
                                  src={item.image}
                                  alt={item.title}
                                  className="h-10 w-10 shrink-0 rounded-lg object-cover"
                                />
                              ) : (
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#e8f3ee] text-xs font-bold text-[#1b7a53]">
                                  B
                                </span>
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold text-zinc-900 dark:text-white">
                                  {item.title}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                  <span className="font-semibold text-[#1b7a53] dark:text-emerald-400">
                                    {formatBDT(item.price)}
                                  </span>{" "}
                                  • {item.condition} • {item.location}
                                </p>
                              </div>
                              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                            </Link>
                          );
                        })}
                      </div>
                    )}
                </div>
              ))}

              {loading && (
                <div className="flex items-start">
                  <div
                    role="status"
                    className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-[#1b7a53]/10 bg-[#f4f8f5] px-3.5 py-2.5 dark:border-[#1b7a53]/20 dark:bg-[#0b1410]"
                  >
                    <span
                      aria-hidden="true"
                      className="bodlo-typing-dot h-2 w-2 rounded-full bg-muted-foreground/70"
                      style={{ animationDelay: "0ms" }}
                    />
                    <span
                      aria-hidden="true"
                      className="bodlo-typing-dot h-2 w-2 rounded-full bg-muted-foreground/70"
                      style={{ animationDelay: "150ms" }}
                    />
                    <span
                      aria-hidden="true"
                      className="bodlo-typing-dot h-2 w-2 rounded-full bg-muted-foreground/70"
                      style={{ animationDelay: "300ms" }}
                    />
                    <span className="sr-only">Bodlo Assistant is typing</span>
                  </div>
                </div>
              )}

              <div ref={scrollRef} />
            </div>

            {/* Suggested Prompts */}
            {suggestedPrompts.length > 0 && !loading && (
              <div
                ref={chipsRef}
                onWheel={handleChipsWheel}
                className="flex gap-1.5 overflow-x-auto border-t border-[#1b7a53]/10 bg-[#f4f8f5]/70 px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden dark:border-[#1b7a53]/20 dark:bg-[#0b1410]/60"
              >
                {suggestedPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendPrompt(prompt)}
                    className="shrink-0 rounded-full border border-[#1b7a53]/20 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 transition-colors hover:border-[#1b7a53] hover:bg-[#e8f3ee] hover:text-[#1b7a53] dark:border-[#1b7a53]/30 dark:bg-[#111e18] dark:text-zinc-200 dark:hover:text-emerald-300"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-[#1b7a53]/15 p-2.5 dark:border-[#1b7a53]/25"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Bodlo Assistant..."
                disabled={loading}
                className="h-9 flex-1 rounded-xl border border-[#1b7a53]/20 bg-white px-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#1b7a53] focus:outline-none focus:ring-2 focus:ring-[#1b7a53]/20 dark:border-[#1b7a53]/30 dark:bg-[#0b1410] dark:text-zinc-100"
              />
              <Button
                type="submit"
                size="sm"
                disabled={loading || !input.trim()}
                className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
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
        className="flex items-center gap-2 rounded-full bg-[#1b7a53] px-4 py-3 text-sm font-semibold text-white shadow-lg transition-all hover:bg-[#145e40]"
        aria-label="Toggle Bodlo Assistant"
      >
        {open ? <X className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
        <span className="hidden sm:inline">Bodlo Assistant</span>
      </button>
    </div>
  );
}

export default BodloAssistantWidget;
