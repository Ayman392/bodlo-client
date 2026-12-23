"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Bot,
  Check,
  Copy,
  ExternalLink,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type KeyboardEvent,
  type SyntheticEvent,
  type WheelEvent,
} from "react";
import { Button } from "@/components/ui/button";
import { ApiError, aiApi } from "@/lib/api";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "bodlo_ai_chat_history";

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
  timestamp: string;
  recommendedListings?: RecommendedListing[];
  isError?: boolean;
  feedback?: "up" | "down" | null;
}

interface AssistantErrorPayload {
  reply?: string;
  listings?: RecommendedListing[];
  recommendedListings?: RecommendedListing[];
  followUps?: string[];
  suggestedPrompts?: string[];
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

type WindowWithSpeech = Window & {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
};

const INITIAL_PROMPTS = [
  "Phones under ৳50,000 in Dhaka",
  "Study desks in Dhanmondi",
  "How do I become a verified seller?",
];

function createWelcomeTurn(): AssistantTurn {
  return {
    id: "welcome",
    role: "assistant",
    content:
      "Hi! I'm **Bodlo Assistant**. Ask me to find live pre-owned listings in BDT by budget, category, or location — or ask how buying, selling, **SSLCommerz** checkout, and verified reviews work on Bodlo.",
    timestamp: "",
  };
}

function formatMessageTime(iso?: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-BD", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function renderInlineFormatted(text: string): ReactNode[] {
  // Split on **bold** segments and ৳ price tokens safely without dangerouslySetInnerHTML
  const parts = text.split(/(\*\*[^*]+\*\*|৳[\d,]+(?:\.\d+)?)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-foreground">
          {renderPriceHighlight(part.slice(2, -2))}
        </strong>
      );
    }
    if (/^৳[\d,]+(?:\.\d+)?$/.test(part)) {
      return (
        <span
          key={idx}
          className="font-semibold text-[#1b7a53] dark:text-emerald-400"
        >
          {part}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function renderPriceHighlight(text: string): ReactNode[] {
  const tokens = text.split(/(৳[\d,]+(?:\.\d+)?)/g);
  return tokens.map((tok, i) =>
    /^৳[\d,]+(?:\.\d+)?$/.test(tok) ? (
      <span key={i} className="text-[#1b7a53] dark:text-emerald-400">
        {tok}
      </span>
    ) : (
      <span key={i}>{tok}</span>
    )
  );
}

function FormattedMarkdown({
  content,
  isUser,
}: {
  content: string;
  isUser: boolean;
}) {
  if (isUser) {
    return <p className="whitespace-pre-wrap break-words">{content}</p>;
  }

  const lines = content.split("\n");
  const blocks: ReactNode[] = [];
  let listItems: { type: "ul" | "ol"; items: string[] } | null = null;

  const flushList = (keyPrefix: string) => {
    if (!listItems) return;
    const Tag = listItems.type;
    blocks.push(
      <Tag
        key={`${keyPrefix}-list`}
        className={cn(
          "my-1.5 space-y-1 pl-4",
          Tag === "ul" ? "list-disc" : "list-decimal"
        )}
      >
        {listItems.items.map((item, i) => (
          <li key={i} className="leading-relaxed">
            {renderInlineFormatted(item)}
          </li>
        ))}
      </Tag>
    );
    listItems = null;
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`empty-${index}`);
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
    const orderedMatch = line.match(/^\d+[.)]\s+(.*)$/);

    if (bulletMatch) {
      if (!listItems || listItems.type !== "ul") {
        flushList(`switch-${index}`);
        listItems = { type: "ul", items: [] };
      }
      listItems.items.push(bulletMatch[1]);
      return;
    }

    if (orderedMatch) {
      if (!listItems || listItems.type !== "ol") {
        flushList(`switch-${index}`);
        listItems = { type: "ol", items: [] };
      }
      listItems.items.push(orderedMatch[1]);
      return;
    }

    flushList(`p-${index}`);
    blocks.push(
      <p key={`p-${index}`} className="leading-relaxed">
        {renderInlineFormatted(line)}
      </p>
    );
  });

  flushList("end");

  return <div className="space-y-1.5 break-words">{blocks}</div>;
}

export function BodloAssistantWidget() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [suggestedPrompts, setSuggestedPrompts] =
    useState<string[]>(INITIAL_PROMPTS);
  const [messages, setMessages] = useState<AssistantTurn[]>(() => [
    createWelcomeTurn(),
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // Hydrate persisted chat history safely after mount (prevents SSR hydration warnings)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AssistantTurn[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed.slice(-40));
        }
      }
    } catch {
      // Ignore corrupt localStorage entries
    }
    const win = window as WindowWithSpeech;
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    setHydrated(true);
  }, []);

  // Persist messages to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(messages.slice(-40))
      );
    } catch {
      // Ignore quota errors
    }
  }, [messages, hydrated]);

  // Auto-scroll on new messages / open
  useEffect(() => {
    if (open) {
      scrollRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading, open]);

  // Allow dashboard sidebar button to open widget
  useEffect(() => {
    const handleOpenAi = () => setOpen(true);
    window.addEventListener("bodlo:open-ai", handleOpenAi);
    return () => window.removeEventListener("bodlo:open-ai", handleOpenAi);
  }, []);

  // Auto-grow composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 104)}px`;
  }, [input]);

  // Cleanup active request & speech recognition on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      recognitionRef.current?.stop();
    };
  }, []);

  const handleChipsWheel = (e: WheelEvent<HTMLDivElement>) => {
    const el = chipsRef.current;
    if (!el) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    }
  };

  const handleStopGenerating = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setLoading(false);
  };

  const handleClearChat = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setLoading(false);
    setMessages([createWelcomeTurn()]);
    setSuggestedPrompts(INITIAL_PROMPTS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleToggleFeedback = (id: string, value: "up" | "down") => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, feedback: m.feedback === value ? null : value } : m
      )
    );
  };

  const handleToggleVoice = () => {
    if (!speechSupported) return;

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as WindowWithSpeech;
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) return;

    const recognition = new Ctor();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };

    recognition.onerror = () => {
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const sendPrompt = async (
    promptText: string,
    overrideHistoryMessages?: AssistantTurn[]
  ) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const baseMessages = overrideHistoryMessages ?? messages;

    const userTurn: AssistantTurn = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    const history = baseMessages
      .filter((m) => m.id !== "welcome" && !m.isError)
      .slice(-8)
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));

    if (overrideHistoryMessages) {
      setMessages([...overrideHistoryMessages, userTurn]);
    } else {
      setMessages((prev) => [...prev, userTurn]);
    }

    setInput("");
    setLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await aiApi.chat(
        { message: trimmed, history },
        { signal: controller.signal }
      );

      const listings =
        res.data?.listings ?? res.data?.recommendedListings ?? [];
      const followUps =
        res.data?.followUps ?? res.data?.suggestedPrompts ?? [];

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: res.data?.reply || "Here is what I found on Bodlo.",
          timestamp: new Date().toISOString(),
          recommendedListings: listings,
        },
      ]);

      if (followUps.length > 0) {
        setSuggestedPrompts(followUps);
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      if (error instanceof ApiError && error.data) {
        const fallback = error.data as AssistantErrorPayload;
        const listings =
          fallback.listings ?? fallback.recommendedListings ?? [];
        const followUps = fallback.followUps ?? fallback.suggestedPrompts ?? [];

        setMessages((prev) => [
          ...prev,
          {
            id: `assistant-fallback-${Date.now()}`,
            role: "assistant",
            content:
              fallback.reply ||
              error.message ||
              "Bodlo Assistant is temporarily unavailable.",
            timestamp: new Date().toISOString(),
            recommendedListings: listings,
            isError: true,
          },
        ]);

        if (followUps.length > 0) {
          setSuggestedPrompts(followUps);
        }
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
            timestamp: new Date().toISOString(),
            isError: true,
          },
        ]);
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setLoading(false);
    }
  };

  const handleRegenerate = (assistantIndex: number) => {
    if (loading) return;
    const prevUserIndex = messages
      .slice(0, assistantIndex)
      .map((m) => m.role)
      .lastIndexOf("user");
    if (prevUserIndex === -1) return;

    const promptToRetry = messages[prevUserIndex].content;
    const historyBeforePrompt = messages.slice(0, prevUserIndex);
    void sendPrompt(promptToRetry, historyBeforePrompt);
  };

  const handleSubmit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (loading) return;
      void sendPrompt(input);
    }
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
            className={cn(
              "mb-3 flex flex-col overflow-hidden rounded-2xl border border-[#1b7a53]/25 bg-[#fbfdfb] shadow-2xl transition-[width,height] duration-200 dark:border-[#1b7a53]/35 dark:bg-[#111e18]",
              expanded
                ? "h-[80vh] max-h-[820px] w-[min(calc(100vw-2rem),520px)]"
                : "h-[560px] max-h-[calc(100svh-6rem)] w-[min(calc(100vw-2rem),380px)]"
            )}
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between bg-[#1b7a53] px-4 py-3 text-white">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold leading-tight">
                    Bodlo Assistant
                  </h2>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/85">
                    <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />
                    Online • Gemini AI
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleClearChat}
                  title="New chat / Clear history"
                  aria-label="Clear chat history"
                  className="rounded-lg p-1.5 transition-colors hover:bg-white/15"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  title={expanded ? "Collapse window" : "Expand window"}
                  aria-label={
                    expanded ? "Collapse chat window" : "Expand chat window"
                  }
                  className="rounded-lg p-1.5 transition-colors hover:bg-white/15"
                >
                  {expanded ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close Bodlo Assistant"
                  className="rounded-lg p-1.5 transition-colors hover:bg-white/15"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto p-3.5 [scrollbar-width:thin] [scrollbar-color:rgba(27,122,83,0.28)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#1b7a53]/25 hover:[&::-webkit-scrollbar-thumb]:bg-[#1b7a53]/45 dark:[&::-webkit-scrollbar-thumb]:bg-emerald-400/25 dark:hover:[&::-webkit-scrollbar-thumb]:bg-emerald-400/45">
              {messages.map((turn, idx) => {
                const isUser = turn.role === "user";
                const showActions = !isUser && turn.id !== "welcome";

                return (
                  <div
                    key={turn.id}
                    className={`group flex flex-col ${
                      isUser ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                        isUser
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
                      <FormattedMarkdown content={turn.content} isUser={isUser} />
                    </div>

                    {/* Interactive Grounded Listing Cards */}
                    {turn.recommendedListings &&
                      turn.recommendedListings.length > 0 && (
                        <div className="mt-2 w-[94%] space-y-2">
                          {turn.recommendedListings.map((item) => {
                            const targetId = item._id || item.id || "";
                            return (
                              <div
                                key={targetId}
                                className="flex flex-col gap-2 rounded-xl border border-[#1b7a53]/15 bg-white p-2.5 transition-colors hover:border-[#1b7a53]/40 dark:border-[#1b7a53]/25 dark:bg-[#0b1410]"
                              >
                                <div className="flex items-center gap-2.5">
                                  {item.image ? (
                                    <img
                                      src={item.image}
                                      alt={item.title}
                                      className="h-11 w-11 shrink-0 rounded-lg object-cover"
                                    />
                                  ) : (
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#e8f3ee] text-xs font-bold text-[#1b7a53]">
                                      B
                                    </span>
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-semibold text-zinc-900 dark:text-white">
                                      {item.title}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                                      <span className="font-semibold text-[#1b7a53] dark:text-emerald-400">
                                        {formatBDT(item.price)}
                                      </span>{" "}
                                      • {item.condition} • {item.location}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <Link
                                    href={`/listings/${targetId}`}
                                    onClick={() => setOpen(false)}
                                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#1b7a53]/25 bg-[#f4f8f5] px-2.5 py-1 text-[11px] font-medium text-zinc-800 transition-colors hover:border-[#1b7a53] hover:text-[#1b7a53] dark:border-[#1b7a53]/30 dark:bg-[#111e18] dark:text-zinc-200 dark:hover:text-emerald-300"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                    View
                                  </Link>
                                  <button
                                    type="button"
                                    disabled={loading}
                                    onClick={() =>
                                      void sendPrompt(
                                        `Tell me more about ${item.title} and whether ${formatBDT(
                                          item.price
                                        )} is a fair deal`
                                      )
                                    }
                                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#1b7a53] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-[#145e40] disabled:opacity-50"
                                  >
                                    <Sparkles className="h-3 w-3" />
                                    Ask AI
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                    {/* Timestamp + Action Bar */}
                    <div
                      className={cn(
                        "mt-1 flex items-center gap-1.5 px-1 text-[10px] text-muted-foreground",
                        isUser && "flex-row-reverse"
                      )}
                    >
                      <span>{formatMessageTime(turn.timestamp)}</span>

                      {showActions && (
                        <div className="flex items-center gap-0.5 opacity-80 transition-opacity group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyMessage(turn.id, turn.content)
                            }
                            aria-label="Copy response"
                            title="Copy"
                            className="rounded p-1 hover:bg-[#1b7a53]/10 hover:text-foreground"
                          >
                            {copiedId === turn.id ? (
                              <Check className="h-3 w-3 text-[#1b7a53] dark:text-emerald-400" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={loading}
                            onClick={() => handleRegenerate(idx)}
                            aria-label="Regenerate response"
                            title="Retry"
                            className="rounded p-1 hover:bg-[#1b7a53]/10 hover:text-foreground disabled:opacity-40"
                          >
                            <RefreshCw className="h-3 w-3" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleFeedback(turn.id, "up")}
                            aria-label="Helpful response"
                            title="Helpful"
                            className={cn(
                              "rounded p-1 hover:bg-[#1b7a53]/10 hover:text-foreground",
                              turn.feedback === "up" &&
                                "text-[#1b7a53] dark:text-emerald-400"
                            )}
                          >
                            <ThumbsUp className="h-3 w-3" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleFeedback(turn.id, "down")}
                            aria-label="Not helpful response"
                            title="Not helpful"
                            className={cn(
                              "rounded p-1 hover:bg-rose-500/10 hover:text-foreground",
                              turn.feedback === "down" && "text-rose-500"
                            )}
                          >
                            <ThumbsDown className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Messenger-Style 3-Dot Typing Bubble */}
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

            {/* Dynamic Follow-Up Chips */}
            {suggestedPrompts.length > 0 && !loading && (
              <div
                ref={chipsRef}
                onWheel={handleChipsWheel}
                className="flex shrink-0 gap-1.5 overflow-x-auto border-t border-[#1b7a53]/10 bg-[#f4f8f5]/70 px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden dark:border-[#1b7a53]/20 dark:bg-[#0b1410]/60"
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

            {/* Auto-Growing Composer + Voice Input + Stop Button */}
            <form
              onSubmit={handleSubmit}
              className="shrink-0 border-t border-[#1b7a53]/15 bg-[#fbfdfb] p-2.5 dark:border-[#1b7a53]/25 dark:bg-[#111e18]"
            >
              <div className="flex items-end gap-1.5">
                <textarea
                  ref={textareaRef}
                  id="bodlo-assistant-input"
                  name="message"
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleTextareaKeyDown}
                  placeholder={
                    listening ? "Listening..." : "Ask Bodlo Assistant..."
                  }
                  disabled={loading}
                  className="max-h-[104px] min-h-9 flex-1 resize-none rounded-xl border border-[#1b7a53]/20 bg-white px-3 py-2 text-xs leading-4 text-zinc-900 placeholder:text-zinc-400 focus:border-[#1b7a53] focus:outline-none focus:ring-2 focus:ring-[#1b7a53]/20 dark:border-[#1b7a53]/30 dark:bg-[#0b1410] dark:text-zinc-100"
                />

                {speechSupported && (
                  <button
                    type="button"
                    onClick={handleToggleVoice}
                    aria-label={listening ? "Stop voice input" : "Voice input"}
                    title={listening ? "Stop listening" : "Voice input"}
                    className={cn(
                      "grid h-9 w-9 shrink-0 place-items-center rounded-xl border transition-colors",
                      listening
                        ? "animate-pulse border-rose-500 bg-rose-500 text-white"
                        : "border-[#1b7a53]/20 bg-white text-zinc-600 hover:border-[#1b7a53] hover:text-[#1b7a53] dark:border-[#1b7a53]/30 dark:bg-[#0b1410] dark:text-zinc-300"
                    )}
                  >
                    {listening ? (
                      <MicOff className="h-3.5 w-3.5" />
                    ) : (
                      <Mic className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}

                {loading ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleStopGenerating}
                    aria-label="Stop generating"
                    title="Stop generating"
                    className="h-9 w-9 shrink-0 rounded-xl bg-rose-600 p-0 text-white hover:bg-rose-700"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!input.trim()}
                    aria-label="Send message"
                    className="h-9 w-9 shrink-0 rounded-xl bg-[#1b7a53] p-0 text-white hover:bg-[#145e40] disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>

              <p className="mt-1.5 flex items-center justify-between px-0.5 text-[10px] text-muted-foreground">
                <span>Enter to send • Shift+Enter for new line</span>
                {input.length > 0 && <span>{input.length}/2000</span>}
              </p>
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
