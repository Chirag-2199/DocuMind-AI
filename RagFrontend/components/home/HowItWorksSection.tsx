"use client";

import React, { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { UploadCloud, Search, CheckCircle2, ArrowRight } from "lucide-react";

const steps = [
    {
        id: 1,
        title: "1. Upload Documents",
        shortDesc: "Drag & drop PDF, DOCX, XLSX, PPTX, or CSV files",
        detail: "Files are processed server-side with strict 10MB validation, split into semantic overlapping chunks, and vectorized instantly.",
        icon: UploadCloud,
        badge: "Server Validation",
        terminal: "> Validating 10MB limit... Chunking 500 tokens / 50 overlap... Upserting Pinecone vectors.",
        preview: {
            title: "Q3_Financial_Summary.pdf",
            status: "Parsed & Vectorized",
            chunks: "84 Chunks",
            extraTitle: "Semantic Overlapping Chunks",
            extraSubtitle: "500 Tokens / 50 Token Overlap",
            tags: ["PDF Table Extraction", "OCR Scanned Fallback", "1024-dim Vectorization"],
            scores: [] as { label: string; score: string }[],
        },
    },
    {
        id: 2,
        title: "2. Hybrid Rerank & Quality Check",
        shortDesc: "Pinecone Sparse/Dense Fusion + FlashRank Reranker",
        detail: "LangGraph queries Pinecone vectors & Postgres full-text keyword indexes simultaneously, then re-scores top candidates using FlashRank before checking relevance quality.",
        icon: Search,
        badge: "Rerank Loop",
        terminal: "> Executing Pinecone Similarity Search & Postgres Full-Text Search... Reranking top passages with FlashRank.",
        preview: {
            title: "Top 5 Candidates Selected",
            status: "Score: 0.94 (Relevant)",
            chunks: "Context Extracted",
            extraTitle: "Query Vector Beam",
            extraSubtitle: "FlashRank Scoring Top 5",
            tags: [] as string[],
            scores: [
                { label: "Doc #1", score: "0.94" },
                { label: "Doc #2", score: "0.89" },
                { label: "Doc #3", score: "0.82" },
                { label: "Doc #4", score: "0.41" },
            ],
        },
    },
    {
        id: 3,
        title: "3. Citation-Backed Response",
        shortDesc: "Real-Time SSE Token Streaming + Citations",
        detail: "Gemini streams verified answers token-by-token alongside exact page citations and response metrics.",
        icon: CheckCircle2,
        badge: "SSE Streaming",
        terminal: "> LangGraph Checkpointer loaded session thread... Streaming SSE tokens via Gemini.",
        preview: {
            title: "Answer Generated in 0.8s",
            status: "100% Citation Accuracy",
            chunks: "3 Sources Linked",
            extraTitle: "Real-Time SSE Stream",
            extraSubtitle: "Gemini 3.6 Flash Active",
            tags: ["Page 12: Operating Income", "Page 14: Revenue Table", "Page 19: Outlook"],
            scores: [] as { label: string; score: string }[],
        },
    },
];

export function HowItWorksSection() {
    const [active, setActive] = useState(1);
    const reduce = useReducedMotion();
    const step = steps[active - 1];
    const p = step.preview;

    return (
        <section className="px-5 py-16 sm:px-8 md:py-24">
            <div className="mx-auto max-w-6xl">
                <p className="text-sm font-bold text-[#2433FF]">Interactive RAG Workflow</p>
                <h2 className={`mt-2 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight text-[#0D1233] sm:text-5xl`}>
                    How DocuMind AI Answers Your Questions
                </h2>
                <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#0D1233]/70">
                    Experience an enterprise-grade retrieval pipeline engineered for speed, accuracy, and absolute precision.
                </p>

                <div className="mt-12 grid items-stretch gap-6 lg:grid-cols-2">
                    {/* Step selectors */}
                    <div className="flex flex-col gap-4">
                        {steps.map((s) => {
                            const Icon = s.icon;
                            const on = active === s.id;
                            return (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => setActive(s.id)}
                                    aria-pressed={on}
                                    className={`flex flex-1 items-start gap-4 rounded-3xl p-6 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433FF] ${on ? "bg-[#2433FF] text-white" : "bg-white text-[#0D1233] hover:bg-white/60"
                                        }`}
                                >
                                    <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${on ? "bg-[#FFE14D] text-[#0D1233]" : "bg-[#E9ECFB] text-[#2433FF]"}`}>
                                        <Icon className="h-6 w-6" />
                                    </span>
                                    <span className="flex-1">
                                        <span className="flex flex-wrap items-center justify-between gap-2">
                                            <span className={`text-lg font-extrabold`}>{s.title}</span>
                                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${on ? "bg-white/20" : "bg-[#E9ECFB]"}`}>{s.badge}</span>
                                        </span>
                                        <span className={`mt-1 block text-sm font-semibold ${on ? "text-[#FFE14D]" : "text-[#2433FF]"}`}>{s.shortDesc}</span>
                                        <span className={`mt-2 block text-sm leading-relaxed ${on ? "text-white/85" : "text-[#0D1233]/70"}`}>{s.detail}</span>
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Preview panel */}
                    <div className="flex min-h-[460px] flex-col justify-between rounded-3xl bg-[#0D1233] p-7 text-white sm:p-8">
                        <div>
                            <div className="mb-6 flex items-center justify-between border-b border-white/15 pb-4">
                                <span className="text-sm font-semibold text-white/70">Pipeline Simulation: Step {active} of 3</span>
                                <div className="flex gap-1.5" aria-hidden="true">
                                    {[1, 2, 3].map((n) => (
                                        <span key={n} className={`h-2.5 w-2.5 rounded-full ${active === n ? "bg-[#FFE14D]" : "bg-white/25"}`} />
                                    ))}
                                </div>
                            </div>

                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={active}
                                    initial={reduce ? false : { opacity: 0, x: 14 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={reduce ? undefined : { opacity: 0, x: -14 }}
                                    transition={{ duration: 0.22 }}
                                    className="space-y-5"
                                >
                                    <div className="flex min-h-[175px] flex-col justify-between rounded-2xl bg-white/10 p-5">
                                        <div>
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <span className={`text-lg font-semibold`}>{p.title}</span>
                                                <span className="rounded-md bg-[#FFE14D] px-2.5 py-1 text-xs font-bold text-[#0D1233]">{p.chunks}</span>
                                            </div>
                                            <p className="mt-1 text-sm text-white/70">
                                                Status: <span className="font-semibold text-white">{p.status}</span>
                                            </p>
                                        </div>

                                        <div className="mt-4 space-y-2 border-t border-white/15 pt-3">
                                            <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-white/65">
                                                <span>{p.extraTitle}</span>
                                                <span>{p.extraSubtitle}</span>
                                            </div>

                                            {active === 2 && (
                                                <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                                                    <motion.div
                                                        className="h-full w-1/2 rounded-full bg-[#FFE14D]"
                                                        animate={reduce ? { x: "50%" } : { x: ["-100%", "200%"] }}
                                                        transition={{ duration: 2, repeat: reduce ? 0 : Infinity, ease: "linear" }}
                                                    />
                                                </div>
                                            )}

                                            {p.scores.length > 0 && (
                                                <div className="flex flex-wrap justify-between gap-2 text-xs">
                                                    {p.scores.map((s, i) => (
                                                        <span key={s.label} className={i < 3 ? "font-bold text-[#FFE14D]" : "text-white/55"}>
                                                            {s.label}: {s.score}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}

                                            {p.tags.length > 0 && (
                                                <div className="flex flex-wrap gap-1.5 pt-1">
                                                    {p.tags.map((t, i) => (
                                                        <span key={t} className="rounded-md border border-white/25 px-2 py-0.5 text-xs font-semibold text-white/90">
                                                            {active === 3 ? `[${i + 1}] ${t}` : `✓ ${t}`}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-white/20 p-4 text-sm">
                                        <p className="font-bold">Under the Hood Execution:</p>
                                        <p className="mt-1 min-h-[36px] font-mono text-xs leading-relaxed text-white/70">{step.terminal}</p>
                                    </div>
                                </motion.div>
                            </AnimatePresence>
                        </div>

                        <div className="flex items-center justify-between border-t border-white/15 pt-5">
                            <div className="flex gap-2">
                                {[1, 2, 3].map((n) => (
                                    <button
                                        key={n}
                                        type="button"
                                        onClick={() => setActive(n)}
                                        aria-label={`Go to step ${n}`}
                                        className={`h-2.5 rounded-full transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE14D] ${active === n ? "w-8 bg-[#FFE14D]" : "w-2.5 bg-white/30 hover:bg-white/60"
                                            }`}
                                    />
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={() => setActive((prev) => (prev % 3) + 1)}
                                className="flex items-center gap-1.5 text-sm font-bold text-[#FFE14D] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFE14D]"
                            >
                                Next Stage
                                <ArrowRight className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}