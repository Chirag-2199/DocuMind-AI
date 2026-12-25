"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import {
    Bot, Copy, Check, FileText, HelpCircle, ChevronDown, ChevronUp, PanelLeft, Plus,
    AlertTriangle, Clock, Hash, ExternalLink, Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { Message, Source } from "@/lib/api";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ChatSkeleton } from "./ChatSkeleton";

/*
  DocuMind AI chat palette
    paper #E9ECFB   ink #0D1233   cobalt #2433FF   marker #FFE14D   white
*/

interface ChatAreaProps {
    messages: Message[];
    isLoading?: boolean;
    isUploading?: boolean;
    uploadingFileName?: string | null;
    sessionTitle?: string;
    sessionDocument?: {
        file_name?: string | null;
        file_size?: number | null;
        file_url?: string | null;
    } | null;
    isHistoryLoading?: boolean;
    statusLabel?: string | null;
    isSidebarOpen?: boolean;
    onToggleSidebar?: () => void;
    onNewChat?: () => void;
    onSendMessage?: (message: string, files: File[]) => void;
}

const STATUS_MAP: Record<string, string> = {
    "classify_intent": "Analyzing query intent...",
    "intent_classifier": "Analyzing query intent...",
    "needs_retrieve": "Searching knowledge base...",
    "needs_retrieval": "Searching knowledge base...",
    "retrieve": "Retrieving document chunks...",
    "retrieve_documents": "Retrieving document chunks...",
    "rerank": "Reranking context relevance...",
    "grade_retrieval": "Checking relevance quality...",
    "check_ambiguity": "Checking query clarity...",
    "rewrite_query": "Optimizing search query...",
    "rephrase_query": "Rephrasing query...",
    "generate_answer": "Generating answer...",
    "generate_direct_answer": "Formulating response...",
    "generate_clarifying_question": "Formulating clarifying question...",
};

function formatStatusLabel(label?: string | null): string {
    if (!label) return "Thinking...";
    const lower = label.toLowerCase().trim();
    if (STATUS_MAP[lower]) return STATUS_MAP[lower];
    if (lower.includes("retrieve")) return "Searching knowledge base...";
    if (lower.includes("intent") || lower.includes("classify")) return "Analyzing query intent...";
    if (lower.includes("grade") || lower.includes("eval")) return "Evaluating context...";
    if (lower.includes("answer") || lower.includes("generate")) return "Formulating response...";
    if (label.includes(" ")) return label;
    return "Thinking...";
}

// ---------- Dual-Buffer Streaming Typewriter Hook (60fps rAF + Adaptive Catch-Up) ----------
function useTypingText(rawTargetText: string, active: boolean, onFrame?: () => void) {
    const fullText = typeof rawTargetText === "string" ? rawTargetText : String(rawTargetText || "");
    const [displayedText, setDisplayedText] = useState("");
    const rafRef = useRef<number | null>(null);
    const displayedRef = useRef(displayedText);
    displayedRef.current = displayedText;

    useEffect(() => {
        if (!active) return;

        const tick = () => {
            const currentLen = displayedRef.current.length;
            const targetLen = fullText.length;
            const diff = targetLen - currentLen;

            if (diff > 0) {
                const increment = diff > 60 ? 3 : diff > 25 ? 2 : 1;
                const nextText = fullText.slice(0, currentLen + increment);
                setDisplayedText(nextText);
                if (onFrame) onFrame();
                rafRef.current = requestAnimationFrame(tick);
            }
        };

        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(tick);

        return () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
        };
    }, [fullText, active, onFrame]);

    if (!active) return fullText;
    return displayedText;
}

// ---------- Streaming Message Wrapper ----------
function StreamingMessage({
    message,
    isStreaming,
    renderTextWithCitations,
    onFrame,
}: {
    message: Message;
    isStreaming: boolean;
    renderTextWithCitations: (children: React.ReactNode, msgId: number, sources?: Source[] | null) => React.ReactNode;
    onFrame?: () => void;
}) {
    const displayedText = useTypingText(message.content, isStreaming, onFrame);
    const isFullyRendered = displayedText === message.content;

    const cleanContent = (message.content || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").trim();
    const isDocConfirmation = cleanContent.includes("Uploaded Document:") || cleanContent.includes("Ingested Text:") || cleanContent.includes("Uploading & Indexing");
    const isCurrentlyIndexing = cleanContent.includes("Uploading & Indexing");

    if (isDocConfirmation) {
        const parts = cleanContent.split("\n\n");
        const titleLine = parts[0] || "";
        const subtitleLine = parts.slice(1).join("\n\n") || "";

        return (
            <div className="flex w-full max-w-2xl items-center justify-between gap-3 rounded-2xl border-2 border-[#0D1233] bg-white p-3.5">
                <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFE14D] text-[#0D1233]">
                        {isCurrentlyIndexing ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="truncate text-sm font-bold text-[#0D1233]">
                            <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
                                a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#2433FF] hover:underline">{children} <ExternalLink className="h-3 w-3" /></a>,
                                p: ({ children }) => <span className="inline">{children}</span>,
                            }}>
                                {titleLine}
                            </ReactMarkdown>
                        </div>
                        {subtitleLine && (
                            <div className="text-xs leading-relaxed text-[#0D1233]/65">
                                <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ p: ({ children }) => <span className="inline">{children}</span> }}>
                                    {subtitleLine}
                                </ReactMarkdown>
                            </div>
                        )}
                    </div>
                </div>

                {!isCurrentlyIndexing && (
                    <span className="hidden shrink-0 items-center gap-1 rounded-full bg-[#0FA968] px-2.5 py-1 text-xs font-bold text-white sm:inline-flex">
                        <Check className="h-3 w-3 stroke-[3]" />
                        Indexed
                    </span>
                )}
            </div>
        );
    }

    return (
        <div className="w-full overflow-visible font-serif text-[17px] leading-relaxed text-[#0D1233]">
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
                p: ({ children }) => <p className="mb-3 overflow-visible leading-relaxed last:mb-0">{renderTextWithCitations(children, message.id, message.sources)}</p>,
                ul: ({ children }) => <ul className="mb-3 list-outside list-disc space-y-2 overflow-visible pl-6">{children}</ul>,
                ol: ({ children }) => <ol className="mb-3 list-outside list-decimal space-y-3 overflow-visible pl-6">{children}</ol>,
                li: ({ children }) => <li className="overflow-visible pl-1 leading-relaxed [&>p]:mb-1 [&>p]:inline">{renderTextWithCitations(children, message.id, message.sources)}</li>,
                h1: ({ children }) => <h1 className="mb-2 mt-5 border-b-2 border-[#0D1233]/15 pb-1 text-2xl font-extrabold">{children}</h1>,
                h2: ({ children }) => <h2 className="mb-2 mt-4 text-xl font-extrabold">{children}</h2>,
                h3: ({ children }) => <h3 className="mb-1 mt-3 text-lg font-bold">{children}</h3>,
                code: ({ children }) => <code className="rounded bg-[#E9ECFB] px-1.5 py-0.5 font-mono text-xs text-[#2433FF]">{children}</code>,
                pre: ({ children }) => <pre className="mb-3 overflow-x-auto rounded-xl bg-[#0D1233] p-4 font-mono text-xs text-white">{children}</pre>,
                strong: ({ children }) => <strong className="font-bold">{children}</strong>,
                blockquote: ({ children }) => <blockquote className="my-3 border-l-4 border-[#FFE14D] pl-4 italic text-[#0D1233]/70">{children}</blockquote>,
                a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#2433FF] underline underline-offset-2 hover:opacity-80">{children}</a>,
                table: ({ children }) => <div className="mb-3 overflow-x-auto"><table className="w-full overflow-hidden rounded-lg border-2 border-[#0D1233]/15 text-sm">{children}</table></div>,
                th: ({ children }) => <th className="border-b-2 border-[#0D1233]/15 bg-[#E9ECFB] px-3 py-2 text-left font-bold">{children}</th>,
                td: ({ children }) => <td className="border-b border-[#0D1233]/10 px-3 py-2">{children}</td>,
            }}>
                {displayedText}
            </ReactMarkdown>
            {isStreaming && !isFullyRendered && (
                <span aria-hidden="true" className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse rounded-sm bg-[#2433FF] align-middle" />
            )}
        </div>
    );
}

function cleanSourceTitle(rawTitle?: any, sessionDocName?: string | null): string {
    const titleStr = typeof rawTitle === "string" ? rawTitle : "";
    if (!titleStr) return sessionDocName || "Document";
    const isPath = titleStr.includes("\\") || titleStr.includes("/");
    let name = isPath ? titleStr.split(/[/\\]/).pop() || titleStr : titleStr;
    if (/^tmp[a-z0-9_]+\.pdf$/i.test(name) || name.startsWith("tmp")) {
        return sessionDocName || "Document.pdf";
    }
    name = name.replace(/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/gi, "");
    name = name.replace(/_[0-9]+@[a-z0-9_.-]+/gi, "");
    name = name.replace(/@[a-z0-9_.-]+/gi, "");
    const extMatch = name.match(/\.([a-z0-9]+)$/i);
    const ext = extMatch ? `.${extMatch[1]}` : "";
    let base = extMatch ? name.slice(0, -ext.length) : name;
    base = base.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
    return base ? `${base}${ext}` : (sessionDocName || "Document.pdf");
}

// Interactive hover popover badge for inline citations [1], [2], [1, 3], etc.
function CitationBadge({
    num,
    source,
    fallbackDocName,
    docUrl,
    onToggleExpand,
}: {
    num: number;
    source?: Source;
    fallbackDocName?: string | null;
    docUrl?: string | null;
    onToggleExpand: () => void;
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [copied, setCopied] = useState(false);
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);

    const handleMouseEnter = () => {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        setIsOpen(true);
    };

    const handleMouseLeave = () => {
        timeoutRef.current = setTimeout(() => setIsOpen(false), 220);
    };

    const handleCopyExcerpt = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!source?.content) return;
        navigator.clipboard.writeText(source.content);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const meta = source?.metadata || {};
    const title = cleanSourceTitle(source?.title || (meta as any).title || (meta as any).source, fallbackDocName);
    const page = meta.page !== undefined && meta.page !== null ? (Number(meta.page) === 0 ? 1 : Number(meta.page)) : null;
    const chunk = meta.chunk_index !== undefined && meta.chunk_index !== null ? Number(meta.chunk_index) + 1 : null;
    const row = meta.row !== undefined && meta.row !== null ? Number(meta.row) + 1 : null;

    return (
        <span
            className="relative -top-0.5 mx-0.5 inline-flex select-none items-center align-super font-sans not-italic"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
        >
            <button
                type="button"
                onClick={(e) => {
                    e.stopPropagation();
                    setIsOpen((prev) => !prev);
                    onToggleExpand();
                }}
                className={cn(
                    "inline-flex h-5 min-w-5 shrink-0 cursor-pointer items-center justify-center rounded px-1.5 text-[11px] font-bold leading-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433FF]",
                    isOpen ? "bg-[#2433FF] text-white" : "bg-[#FFE14D] text-[#0D1233] hover:bg-[#2433FF] hover:text-white"
                )}
                title={`Citation [${num}]: ${title}`}
                aria-label={`Citation ${num}: ${title}`}
            >
                {num}
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 4, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 2, scale: 0.97 }}
                        transition={{ duration: 0.12, ease: "easeOut" }}
                        style={{ width: "400px", maxWidth: "88vw", height: "205px" }}
                        className="pointer-events-auto absolute bottom-full left-1/2 z-[99999] mb-3 flex -translate-x-1/2 flex-col rounded-2xl border-2 border-[#0D1233] bg-white p-3.5 text-left font-sans shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-[#0D1233]/10 pb-2">
                            <div className="flex min-w-0 items-center gap-2">
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#2433FF] text-[11px] font-bold text-white">{num}</span>
                                <div className="min-w-0 truncate">
                                    <p className="flex items-center gap-1 truncate text-xs font-bold text-[#0D1233]">
                                        <FileText className="h-3.5 w-3.5 shrink-0 text-[#2433FF]" />
                                        <span className="truncate">{title}</span>
                                    </p>
                                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#0D1233]/60">
                                        {page !== null && <span>Page {page}</span>}
                                        {row !== null && <span>• Row {row}</span>}
                                        {chunk !== null && <span>• Chunk #{chunk}</span>}
                                    </div>
                                </div>
                            </div>

                            {docUrl && (
                                <a
                                    href={docUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex shrink-0 items-center gap-1 rounded-md bg-[#E9ECFB] px-2 py-1 text-[11px] font-bold text-[#2433FF] transition-colors hover:bg-[#2433FF] hover:text-white"
                                    title="Open original document"
                                >
                                    <ExternalLink className="h-3 w-3" />
                                    Doc
                                </a>
                            )}
                        </div>

                        <div className="my-2 min-h-0 flex-1 select-text overflow-y-auto whitespace-pre-wrap rounded-xl border-l-4 border-[#FFE14D] bg-[#E9ECFB]/70 p-2.5 text-xs leading-relaxed text-[#0D1233]">
                            {source?.content ? (
                                <p className="whitespace-pre-wrap leading-relaxed">{source.content.trim()}</p>
                            ) : (
                                <p className="italic text-[#0D1233]/60">No text excerpt available for citation [{num}].</p>
                            )}
                        </div>

                        <div className="flex shrink-0 items-center justify-between border-t-2 border-[#0D1233]/10 pt-2">
                            <span className="flex items-center gap-1.5 text-[11px] font-bold text-[#0D1233]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#0FA968]" />
                                Verified citation
                            </span>
                            <button
                                onClick={handleCopyExcerpt}
                                className="flex cursor-pointer items-center gap-1 rounded-md border-2 border-[#0D1233] px-2.5 py-0.5 text-[11px] font-bold text-[#0D1233] transition-colors hover:bg-[#0D1233] hover:text-white"
                            >
                                {copied ? (<><Check className="h-3 w-3" /><span>Copied</span></>) : (<><Copy className="h-3 w-3" /><span>Copy</span></>)}
                            </button>
                        </div>

                        <div className="pointer-events-none absolute -bottom-2 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-[#0D1233] bg-white" />
                    </motion.div>
                )}
            </AnimatePresence>
        </span>
    );
}

// ---------- Main ChatArea ----------
export function ChatArea({
    messages,
    isLoading,
    isUploading = false,
    uploadingFileName = null,
    sessionTitle,
    sessionDocument,
    isHistoryLoading,
    statusLabel,
    isSidebarOpen,
    onToggleSidebar,
    onNewChat,
    onSendMessage,
}: ChatAreaProps) {
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const [expandedSourceIndex, setExpandedSourceIndex] = useState<{ [msgId: number]: number | null }>({});
    const [copiedId, setCopiedId] = useState<number | null>(null);

    const scrollToBottom = (smooth = true) => {
        if (!scrollContainerRef.current || messages.length === 0) return;
        const { scrollHeight, scrollTop, clientHeight } = scrollContainerRef.current;
        const isNearBottom = scrollHeight - scrollTop - clientHeight < 200;
        if (isNearBottom || messages.length <= 2) {
            messagesEndRef.current?.scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
        }
    };

    useEffect(() => { scrollToBottom(); }, [messages, isLoading, isUploading, statusLabel]);

    const handleCopy = useCallback((text: string, id: number) => {
        navigator.clipboard.writeText(text);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    }, []);

    const toggleSourceExpand = useCallback((msgId: number, idx: number) => {
        setExpandedSourceIndex((prev) => ({ ...prev, [msgId]: prev[msgId] === idx ? null : idx }));
    }, []);

    const handleSuggestionClick = (prompt: string) => { if (onSendMessage) onSendMessage(prompt, []); };

    // Support single citations [1] as well as array citations [1, 3], [1, 2, 3], [1-3]
    const renderTextWithCitations = useCallback((children: React.ReactNode, msgId: number, sources?: Source[] | null): React.ReactNode => {
        if (typeof children === "string") {
            const parts = children.split(/(\[\s*\d+(?:\s*[,–-]\s*\d+)*\s*\])/g);
            if (parts.length <= 1) return children;
            return parts.map((part, i) => {
                const innerMatch = part.match(/^\[([\d\s,–-]+)\]$/);
                if (innerMatch && sources && sources.length > 0) {
                    const rawNumbers = innerMatch[1];
                    const numTokens = rawNumbers.split(/[,]+/);
                    const nums: number[] = [];

                    for (const token of numTokens) {
                        const trimmed = token.trim();
                        const rangeMatch = trimmed.match(/^(\d+)\s*[–-]\s*(\d+)$/);
                        if (rangeMatch) {
                            const start = parseInt(rangeMatch[1]);
                            const end = parseInt(rangeMatch[2]);
                            if (start <= end && end - start < 10) {
                                for (let n = start; n <= end; n++) nums.push(n);
                            } else {
                                nums.push(start, end);
                            }
                        } else {
                            const parsed = parseInt(trimmed);
                            if (!isNaN(parsed) && parsed > 0) nums.push(parsed);
                        }
                    }

                    if (nums.length > 0) {
                        return (
                            <span key={i} className="inline-flex select-none items-center gap-0.5 whitespace-nowrap align-baseline font-sans leading-none not-italic">
                                {nums.map((citationNum, subIdx) => {
                                    const src = sources[citationNum - 1];
                                    return (
                                        <CitationBadge
                                            key={`${i}-${subIdx}`}
                                            num={citationNum}
                                            source={src}
                                            fallbackDocName={sessionDocument?.file_name}
                                            docUrl={sessionDocument?.file_url}
                                            onToggleExpand={() => toggleSourceExpand(msgId, citationNum - 1)}
                                        />
                                    );
                                })}
                            </span>
                        );
                    }
                }
                return part;
            });
        }
        return children;
    }, [toggleSourceExpand, sessionDocument]);

    const hasDocument = !!sessionDocument?.file_name;

    const displayMessages = React.useMemo(() => {
        if (!messages || messages.length === 0) return [];
        const seenIds = new Set<number>();
        const seenContent = new Set<string>();
        const deduplicated: Message[] = [];

        for (const msg of messages) {
            if (msg.id && seenIds.has(msg.id)) continue;
            const contentKey = `${msg.role}:${msg.content.trim()}`;
            if (msg.content.trim() && seenContent.has(contentKey)) continue;

            if (hasDocument && msg.role === "assistant") {
                const clean = (msg.content || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").trim();
                if (clean.includes("Uploaded Document:") || clean.includes("Uploading & Indexing")) continue;
            }

            if (msg.id) seenIds.add(msg.id);
            if (msg.content.trim()) seenContent.add(contentKey);
            deduplicated.push(msg);
        }
        return deduplicated;
    }, [messages, hasDocument]);

    const userMessages = React.useMemo(() => displayMessages.filter((m) => m.role === "user"), [displayMessages]);

    const lastAssistantIdx = React.useMemo(() => {
        for (let i = displayMessages.length - 1; i >= 0; i--) {
            if (displayMessages[i].role === "assistant") return i;
        }
        return -1;
    }, [displayMessages]);

    const suggestions = [
        ["Summarize document", "Summarize the main contents and key facts from this document."],
        ["Key takeaways", "What are the key points and takeaways in this document?"],
        ["Extract key data", "List all structured data, figures, and important details mentioned in this document."],
    ];

    return (
        <div className="relative flex h-full flex-1 flex-col overflow-hidden bg-[#E9ECFB] text-[#0D1233]">
            {/* Header */}
            <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b-2 border-[#0D1233] bg-white px-4">
                <div className="flex min-w-0 items-center gap-3">
                    {!isSidebarOpen && onToggleSidebar && (
                        <button onClick={onToggleSidebar} className="shrink-0 cursor-pointer rounded-lg border-2 border-[#0D1233] p-1.5 transition-colors hover:bg-[#0D1233] hover:text-white" title="Expand sidebar" aria-label="Expand sidebar">
                            <PanelLeft className="h-4 w-4" />
                        </button>
                    )}
                    {!isSidebarOpen && (
                        <Link href="/" className="hidden shrink-0 items-center gap-2 text-base font-extrabold sm:flex">
                            <span aria-hidden="true" className="relative h-6 w-6 rounded-md bg-[#2433FF]">
                                <span className="absolute inset-x-1 top-[9px] h-1.5 rounded-sm bg-[#FFE14D]" />
                            </span>
                            DocuMind AI
                        </Link>
                    )}
                    <div className="flex min-w-0 items-center gap-2">
                        {!isSidebarOpen && <span className="hidden h-5 w-0.5 bg-[#0D1233]/20 sm:block" />}
                        <FileText className="h-4 w-4 shrink-0 text-[#2433FF]" />
                        <span className="truncate text-sm font-bold">
                            {cleanSourceTitle(sessionTitle || sessionDocument?.file_name || "DocuMind AI Assistant", sessionDocument?.file_name)}
                        </span>
                    </div>
                </div>
                {onNewChat && (
                    <button onClick={onNewChat} className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#2433FF] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0D1233]" title="Start New Chat">
                        <Plus className="h-3.5 w-3.5 stroke-[3]" />
                        <span className="hidden sm:inline">New Chat</span>
                    </button>
                )}
            </div>

            {/* Scroll Area */}
            <div ref={scrollContainerRef} className={cn("flex flex-1 flex-col overflow-y-auto px-4 py-6 sm:px-6", !hasDocument && displayMessages.length === 0 && "items-center justify-center")}>
                {isHistoryLoading ? (
                    <ChatSkeleton />
                ) : (
                    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-1.5">
                        {/* Pinned document banner */}
                        {hasDocument && !isUploading && (
                            <motion.div
                                initial={{ opacity: 0, y: -6 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="flex w-full shrink-0 items-center justify-between gap-3 rounded-2xl bg-[#0D1233] p-4 font-sans text-white"
                            >
                                <div className="flex min-w-0 items-center gap-3">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFE14D] text-[#0D1233]">
                                        <FileText className="h-5 w-5" />
                                    </span>
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="max-w-xs truncate text-sm font-bold sm:max-w-md">{sessionDocument?.file_name}</p>
                                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#0FA968] px-2.5 py-0.5 text-[11px] font-bold">
                                                <Check className="h-3 w-3 stroke-[3]" />
                                                Indexed &amp; Ready
                                            </span>
                                        </div>
                                        <p className="mt-0.5 text-xs text-white/65">
                                            {sessionDocument?.file_size ? `${(sessionDocument.file_size / (1024 * 1024)).toFixed(2)} MB • ` : ""}Ready for instant search &amp; Q&amp;A
                                        </p>
                                    </div>
                                </div>
                                {sessionDocument?.file_url && (
                                    <a
                                        href={sessionDocument.file_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#0D1233] transition-colors hover:bg-[#FFE14D]"
                                        title="View original document in new tab"
                                    >
                                        <ExternalLink className="h-3.5 w-3.5" />
                                        <span className="hidden sm:inline">View Doc</span>
                                    </a>
                                )}
                            </motion.div>
                        )}

                        {/* Empty state: no document, no messages */}
                        {!hasDocument && displayMessages.length === 0 && !isLoading ? (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}
                                className="mx-auto my-auto flex w-full max-w-xl flex-col items-start space-y-5 py-8">
                                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFE14D] text-[#0D1233]">
                                    <FileText className="h-7 w-7" />
                                </span>
                                <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight md:text-5xl">
                                    Ask anything from your documents
                                </h1>
                                <p className="max-w-md text-base leading-relaxed text-[#0D1233]/70">
                                    Upload a PDF, DOCX, XLSX, PPTX, CSV, or text file to extract verified, cited answers strictly grounded in your content.
                                </p>
                            </motion.div>
                        ) : hasDocument && userMessages.length === 0 && !isLoading ? (
                            /* Document-ready state */
                            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-auto my-auto flex w-full max-w-xl flex-col items-start space-y-5 py-8">
                                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0FA968] text-white">
                                    <Check className="h-6 w-6 stroke-[3]" />
                                </span>
                                <div className="space-y-2">
                                    <h2 className="text-3xl font-extrabold leading-tight tracking-tight">
                                        {sessionDocument?.file_name ? cleanSourceTitle(sessionDocument.file_name) : "Document Ready"}
                                    </h2>
                                    <p className="max-w-md text-base text-[#0D1233]/70">
                                        Ask any question below to extract facts, tables, and cited answers from this document.
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                    {suggestions.map(([label, prompt]) => (
                                        <button
                                            key={label}
                                            onClick={() => handleSuggestionClick(prompt)}
                                            className="cursor-pointer rounded-full border-2 border-[#0D1233] px-4 py-2 text-sm font-bold transition-colors hover:bg-[#0D1233] hover:text-white"
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            </motion.div>
                        ) : (
                            <>
                                {displayMessages.map((message, msgIndex) => {
                                    const isStreamingMsg = isLoading && msgIndex === lastAssistantIdx && message.role === "assistant";
                                    const isDocMsg =
                                        (message.content || "").includes("Uploaded Document:") ||
                                        (message.content || "").includes("Ingested Text:") ||
                                        (message.content || "").includes("Uploading & Indexing");

                                    return (
                                        <motion.div key={message.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}
                                            className={cn("flex w-full", message.role === "user" ? "justify-end" : "justify-start")}>
                                            <div className={cn("flex min-w-0 flex-col gap-2", message.role === "user" ? "max-w-[85%] items-end" : "w-full items-start")}>
                                                {message.needs_clarification && (
                                                    <div className="flex items-center gap-1.5 rounded-full bg-[#FFE14D] px-3 py-1 text-xs font-bold text-[#0D1233]">
                                                        <HelpCircle className="h-3.5 w-3.5" />
                                                        <span>Clarification needed</span>
                                                    </div>
                                                )}

                                                {message.role === "user" ? (
                                                    <div className="flex flex-col items-end gap-1">
                                                        <div className="whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-[#2433FF] px-4 py-2.5 font-serif text-[17px] leading-relaxed text-white">
                                                            {message.content}
                                                        </div>
                                                        <button
                                                            onClick={() => handleCopy(message.content, message.id)}
                                                            className="flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold text-[#0D1233]/60 transition-colors hover:bg-white hover:text-[#0D1233]"
                                                            title="Copy message"
                                                            aria-label="Copy message"
                                                        >
                                                            {copiedId === message.id ? (
                                                                <><Check className="h-3 w-3 text-[#0FA968]" /><span className="text-[#0FA968]">Copied!</span></>
                                                            ) : (
                                                                <Copy className="h-3 w-3" />
                                                            )}
                                                        </button>
                                                    </div>
                                                ) : isDocMsg ? (
                                                    <StreamingMessage
                                                        message={message}
                                                        isStreaming={!!isStreamingMsg}
                                                        renderTextWithCitations={renderTextWithCitations}
                                                        onFrame={scrollToBottom}
                                                    />
                                                ) : (
                                                    <div className="flex w-full items-start gap-3">
                                                        <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0D1233] text-[#FFE14D]">
                                                            <Bot className="h-4 w-4" />
                                                        </span>
                                                        <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm bg-white p-5">
                                                            <StreamingMessage
                                                                message={message}
                                                                isStreaming={!!isStreamingMsg}
                                                                renderTextWithCitations={renderTextWithCitations}
                                                                onFrame={scrollToBottom}
                                                            />

                                                            {/* Sources & citations */}
                                                            {message.sources && message.sources.length > 0 && (
                                                                <div className="mt-4 w-full space-y-3 border-t-2 border-[#0D1233]/10 pt-4 font-sans">
                                                                    <div className="flex items-center gap-2 text-xs font-bold text-[#0D1233]/70">
                                                                        <span>Verified sources</span>
                                                                        <span className="rounded-full bg-[#FFE14D] px-2 py-0.5 text-[11px] font-bold text-[#0D1233]">{message.sources.length}</span>
                                                                    </div>

                                                                    <div className="flex flex-wrap gap-2">
                                                                        {message.sources.map((source, idx) => {
                                                                            const isExpanded = expandedSourceIndex[message.id] === idx;
                                                                            const meta = source.metadata || {};
                                                                            const displayTitle = cleanSourceTitle(source.title || (meta as any).title || (meta as any).source, sessionDocument?.file_name);

                                                                            let metaBadge = "";
                                                                            if (meta.row !== undefined && meta.row !== null) {
                                                                                metaBadge = `Row ${Number(meta.row) + 1}`;
                                                                            } else if (meta.page !== undefined && meta.page !== null) {
                                                                                metaBadge = `Page ${Number(meta.page) === 0 ? 1 : Number(meta.page)}`;
                                                                            } else if (meta.sheet) {
                                                                                metaBadge = String(meta.sheet);
                                                                            } else if (meta.chunk_index !== undefined && meta.chunk_index !== null) {
                                                                                metaBadge = `Chunk ${Number(meta.chunk_index) + 1}`;
                                                                            }

                                                                            return (
                                                                                <button
                                                                                    key={idx}
                                                                                    onClick={() => toggleSourceExpand(message.id, idx)}
                                                                                    aria-expanded={isExpanded}
                                                                                    className={cn(
                                                                                        "flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-[#0D1233] px-3 py-1 text-xs font-bold transition-colors",
                                                                                        isExpanded ? "bg-[#0D1233] text-white" : "hover:bg-[#E9ECFB]"
                                                                                    )}
                                                                                    title={`View citation [${idx + 1}]`}
                                                                                >
                                                                                    <span className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded text-[10px] font-bold", isExpanded ? "bg-[#FFE14D] text-[#0D1233]" : "bg-[#FFE14D]")}>
                                                                                        {idx + 1}
                                                                                    </span>
                                                                                    <span className="max-w-[130px] truncate">{displayTitle}</span>
                                                                                    {metaBadge && <span className={cn("shrink-0 font-medium", isExpanded ? "text-white/70" : "text-[#0D1233]/60")}>• {metaBadge}</span>}
                                                                                    {isExpanded ? <ChevronUp className="h-3 w-3 shrink-0" /> : <ChevronDown className="h-3 w-3 shrink-0" />}
                                                                                </button>
                                                                            );
                                                                        })}
                                                                    </div>

                                                                    {/* Expanded source inspector */}
                                                                    <AnimatePresence>
                                                                        {expandedSourceIndex[message.id] !== undefined && expandedSourceIndex[message.id] !== null && message.sources[expandedSourceIndex[message.id]!] && (() => {
                                                                            const activeSrc = message.sources[expandedSourceIndex[message.id]!];
                                                                            const srcIdx = expandedSourceIndex[message.id]!;
                                                                            const meta = activeSrc.metadata || {};
                                                                            const isSrcCopied = copiedId === (message.id * 1000 + srcIdx);
                                                                            const displayTitle = cleanSourceTitle(activeSrc.title || (meta as any).title || (meta as any).source, sessionDocument?.file_name);
                                                                            const pageDisplay = meta.page !== undefined && meta.page !== null ? (Number(meta.page) === 0 ? 1 : Number(meta.page)) : null;

                                                                            return (
                                                                                <motion.div
                                                                                    initial={{ opacity: 0, y: 4, height: 0 }}
                                                                                    animate={{ opacity: 1, y: 0, height: "auto" }}
                                                                                    exit={{ opacity: 0, y: 4, height: 0 }}
                                                                                    transition={{ duration: 0.2 }}
                                                                                    className="overflow-hidden"
                                                                                >
                                                                                    <div className="space-y-3 rounded-2xl border-2 border-[#2433FF] bg-white p-4">
                                                                                        <div className="flex items-center justify-between gap-2 border-b-2 border-[#0D1233]/10 pb-3">
                                                                                            <div className="flex min-w-0 items-center gap-2.5">
                                                                                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#2433FF] text-xs font-bold text-white">{srcIdx + 1}</span>
                                                                                                <div className="min-w-0 truncate">
                                                                                                    <div className="flex items-center gap-1.5 truncate">
                                                                                                        <FileText className="h-3.5 w-3.5 shrink-0 text-[#2433FF]" />
                                                                                                        <p className="truncate text-xs font-bold">{displayTitle}</p>
                                                                                                    </div>
                                                                                                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#0D1233]/60">
                                                                                                        {pageDisplay !== null && <span>Page {pageDisplay}</span>}
                                                                                                        {meta.row !== undefined && meta.row !== null && <span>• Row {Number(meta.row) + 1}</span>}
                                                                                                        {meta.sheet ? <span>• Sheet: {String(meta.sheet)}</span> : null}
                                                                                                        {meta.chunk_index !== undefined && meta.chunk_index !== null && <span>• Chunk #{Number(meta.chunk_index) + 1}</span>}
                                                                                                    </div>
                                                                                                </div>
                                                                                            </div>

                                                                                            <div className="flex shrink-0 items-center gap-1.5">
                                                                                                {sessionDocument?.file_url && (
                                                                                                    <a
                                                                                                        href={sessionDocument.file_url}
                                                                                                        target="_blank"
                                                                                                        rel="noopener noreferrer"
                                                                                                        className="flex cursor-pointer items-center gap-1 rounded-md bg-[#E9ECFB] px-2 py-1 text-[11px] font-bold text-[#2433FF] transition-colors hover:bg-[#2433FF] hover:text-white"
                                                                                                        title="Open original document in new tab"
                                                                                                    >
                                                                                                        <ExternalLink className="h-3 w-3" />
                                                                                                        <span className="hidden sm:inline">View Doc</span>
                                                                                                    </a>
                                                                                                )}
                                                                                                <button
                                                                                                    onClick={() => handleCopy(activeSrc.content, message.id * 1000 + srcIdx)}
                                                                                                    className="flex cursor-pointer items-center gap-1 rounded-md border-2 border-[#0D1233] px-2 py-0.5 text-[11px] font-bold transition-colors hover:bg-[#0D1233] hover:text-white"
                                                                                                    title="Copy citation snippet"
                                                                                                >
                                                                                                    {isSrcCopied ? (<><Check className="h-3 w-3" /><span>Copied</span></>) : (<><Copy className="h-3 w-3" /><span>Copy quote</span></>)}
                                                                                                </button>
                                                                                            </div>
                                                                                        </div>

                                                                                        <div className="text-xs leading-relaxed">
                                                                                            {(() => {
                                                                                                const rawContent = activeSrc.content || "";

                                                                                                // Spreadsheet key-value rows
                                                                                                if (rawContent.includes("Row Data:") || (rawContent.includes("File:") && rawContent.includes("Sheet:"))) {
                                                                                                    const parts = rawContent.split("Row Data:");
                                                                                                    const headerInfo = parts[0]?.trim();
                                                                                                    const rowData = parts[1]?.trim() || "";

                                                                                                    const kvRegex = /([A-Za-z0-9_\s–-]+):/g;
                                                                                                    let match;
                                                                                                    const matches: { key: string; index: number }[] = [];
                                                                                                    while ((match = kvRegex.exec(rowData)) !== null) {
                                                                                                        matches.push({ key: match[1].trim(), index: match.index + match[0].length });
                                                                                                    }

                                                                                                    const kvPairs: { key: string; value: string }[] = [];
                                                                                                    if (matches.length > 0) {
                                                                                                        for (let i = 0; i < matches.length; i++) {
                                                                                                            const cur = matches[i];
                                                                                                            const next = matches[i + 1];
                                                                                                            const startIdx = cur.index;
                                                                                                            const endIdx = next ? next.index - matches[i + 1].key.length - 1 : rowData.length;
                                                                                                            const val = rowData.slice(startIdx, endIdx).trim();
                                                                                                            if (cur.key && val) kvPairs.push({ key: cur.key, value: val });
                                                                                                        }
                                                                                                    }

                                                                                                    if (kvPairs.length > 0) {
                                                                                                        return (
                                                                                                            <div className="space-y-2.5">
                                                                                                                {headerInfo && (
                                                                                                                    <div className="flex flex-wrap gap-1.5 pb-1 text-[11px] text-[#0D1233]/70">
                                                                                                                        {headerInfo.split("|").map((h, i) => (
                                                                                                                            <span key={i} className="rounded bg-[#E9ECFB] px-2 py-0.5">{h.trim()}</span>
                                                                                                                        ))}
                                                                                                                    </div>
                                                                                                                )}
                                                                                                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                                                                                                    {kvPairs.map((kv, i) => (
                                                                                                                        <div key={i} className="flex flex-col rounded-lg bg-[#E9ECFB] p-2.5">
                                                                                                                            <span className="text-[11px] font-bold text-[#0D1233]/60">{kv.key}</span>
                                                                                                                            <span className="mt-0.5 break-all text-xs font-semibold">
                                                                                                                                {kv.value.startsWith("http") ? (
                                                                                                                                    <a href={kv.value} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#2433FF] hover:underline">
                                                                                                                                        <span className="truncate">{kv.value}</span>
                                                                                                                                        <ExternalLink className="h-3 w-3 shrink-0" />
                                                                                                                                    </a>
                                                                                                                                ) : kv.value}
                                                                                                                            </span>
                                                                                                                        </div>
                                                                                                                    ))}
                                                                                                                </div>
                                                                                                            </div>
                                                                                                        );
                                                                                                    }
                                                                                                }

                                                                                                // Narrative or fee-structure text
                                                                                                const lines = rawContent.split("\n").filter((l) => l.trim().length > 0);
                                                                                                const looksLikeListOrTable = lines.length > 2 && lines.some((l) => /^\d+\s+[A-Za-z]|:\s*\d+|\b(Total|Fee|Rs|INR)\b/i.test(l));

                                                                                                if (looksLikeListOrTable) {
                                                                                                    return (
                                                                                                        <div className="space-y-1 rounded-lg bg-[#E9ECFB] p-3">
                                                                                                            {lines.map((line, lineIdx) => {
                                                                                                                const isHeaderOrTotal = /^(Total|[A-Z]\.|\d+\.)/i.test(line.trim());
                                                                                                                return (
                                                                                                                    <div
                                                                                                                        key={lineIdx}
                                                                                                                        className={cn(
                                                                                                                            "flex items-start justify-between gap-2 rounded px-2 py-1 font-mono text-xs leading-relaxed",
                                                                                                                            isHeaderOrTotal ? "bg-white font-bold" : "text-[#0D1233]/90"
                                                                                                                        )}
                                                                                                                    >
                                                                                                                        <span>{line}</span>
                                                                                                                    </div>
                                                                                                                );
                                                                                                            })}
                                                                                                        </div>
                                                                                                    );
                                                                                                }

                                                                                                return (
                                                                                                    <div className="rounded-r-lg border-l-4 border-[#FFE14D] bg-[#E9ECFB]/70 py-2 pl-3.5">
                                                                                                        <p className="whitespace-pre-wrap text-xs leading-relaxed">{rawContent}</p>
                                                                                                    </div>
                                                                                                );
                                                                                            })()}
                                                                                        </div>
                                                                                    </div>
                                                                                </motion.div>
                                                                            );
                                                                        })()}
                                                                    </AnimatePresence>
                                                                </div>
                                                            )}

                                                            {/* Response toolbar: metrics and copy */}
                                                            {!isStreamingMsg && (
                                                                <div className="mt-4 flex w-full flex-wrap items-center justify-between gap-2 border-t-2 border-[#0D1233]/10 pt-3 font-sans">
                                                                    <div className="flex flex-wrap items-center gap-2">
                                                                        {message.metrics?.time !== undefined && message.metrics.time !== null && Number(message.metrics.time) > 0 && (
                                                                            <div className="flex items-center gap-1.5 rounded-full bg-[#E9ECFB] px-3 py-1 text-xs font-bold">
                                                                                <Clock className="h-3.5 w-3.5 shrink-0 text-[#2433FF]" />
                                                                                <span>{message.metrics.time}s</span>
                                                                            </div>
                                                                        )}
                                                                        {Boolean(message.metrics?.total_tokens || message.metrics?.output_tokens || message.metrics?.input_tokens) && (
                                                                            <div className="flex items-center gap-1.5 rounded-full bg-[#E9ECFB] px-3 py-1 text-xs font-bold">
                                                                                <Hash className="h-3.5 w-3.5 shrink-0 text-[#2433FF]" />
                                                                                <span>{message.metrics?.total_tokens || ((message.metrics?.input_tokens || 0) + (message.metrics?.output_tokens || 0))} tokens</span>
                                                                            </div>
                                                                        )}
                                                                        {message.metrics?.low_confidence && (
                                                                            <div className="flex items-center gap-1.5 rounded-full bg-[#FFE14D] px-3 py-1 text-xs font-bold">
                                                                                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                                                                <span>Low confidence</span>
                                                                            </div>
                                                                        )}
                                                                    </div>

                                                                    {message.content && message.content.trim().length > 0 && (
                                                                        <button
                                                                            onClick={() => handleCopy(message.content, message.id)}
                                                                            className="flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-[#0D1233] px-3 py-1 text-xs font-bold transition-colors hover:bg-[#0D1233] hover:text-white"
                                                                            title="Copy response"
                                                                        >
                                                                            {copiedId === message.id ? (<><Check className="h-3.5 w-3.5" /><span>Copied!</span></>) : (<><Copy className="h-3.5 w-3.5" /><span>Copy</span></>)}
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </>
                        )}

                        {/* Streaming indicator */}
                        {isLoading && !isUploading && (messages.length === 0 || messages[messages.length - 1]?.role === "user" || messages[messages.length - 1]?.content === "") && (
                            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex justify-start">
                                <div className="flex items-center gap-3 rounded-2xl rounded-tl-sm bg-white px-4 py-3 text-sm">
                                    <div className="flex gap-1" aria-hidden="true">
                                        <span className="h-2 w-2 animate-bounce rounded-full bg-[#2433FF] [animation-delay:0ms]" />
                                        <span className="h-2 w-2 animate-bounce rounded-full bg-[#2433FF] [animation-delay:150ms]" />
                                        <span className="h-2 w-2 animate-bounce rounded-full bg-[#2433FF] [animation-delay:300ms]" />
                                    </div>
                                    <span className="font-sans font-semibold">{formatStatusLabel(statusLabel)}</span>
                                </div>
                            </motion.div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>
                )}
                {messages.length === 0 && <div ref={messagesEndRef} />}
            </div>
        </div>
    );
}