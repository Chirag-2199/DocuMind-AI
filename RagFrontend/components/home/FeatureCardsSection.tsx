import React from "react";
import { FileText, Database, Zap, Layers, CheckCircle2 } from "lucide-react";

const features = [
    {
        number: "01",
        icon: FileText,
        title: "Multi-Format Document Support",
        tagline: "Ingest PDF, DOCX, XLSX, PPTX & CSV",
        desc: "Ingest any document type effortlessly. Server-side 10MB file validation occurs instantly before parsing text into 500-token semantic chunks with 50-token overlapping boundaries.",
        badge: "Multi-Format Ingestion",
        stats: ["PDF / DOCX / XLSX", "PPTX / CSV", "10MB Server Validation"],
        theme: { card: "bg-white text-[#0D1233]", sub: "text-[#0D1233]/70", tag: "text-[#2433FF]", chip: "bg-[#E9ECFB]", icon: "bg-[#2433FF] text-white", num: "text-[#2433FF]", check: "text-[#2433FF]", badge: "border-[#0D1233]/25" },
    },
    {
        number: "02",
        icon: Database,
        title: "Pinecone Hybrid Vector Search",
        tagline: "Dense Vectors + Full-Text Keywords",
        desc: "Executes simultaneous dense embedding vector similarity queries alongside Postgres full-text keyword matching using Reciprocal Rank Fusion (RRF) for 99.4% precision.",
        badge: "Sparse + Dense RRF",
        stats: ["Pinecone Indexing", "Postgres FTS Match", "Reciprocal Rank Fusion"],
        theme: { card: "bg-[#2433FF] text-white", sub: "text-white/85", tag: "text-[#FFE14D]", chip: "bg-white/15", icon: "bg-[#FFE14D] text-[#0D1233]", num: "text-[#FFE14D]", check: "text-[#FFE14D]", badge: "border-white/40" },
    },
    {
        number: "03",
        icon: Zap,
        title: "FlashRank Candidate Reranking",
        tagline: "Ultra-Fast Context Re-scoring",
        desc: "Reranks top candidate passages before passing context to the Gemini LLM. Eliminates irrelevant noise, preserving token budget and driving millisecond latency.",
        badge: "FlashRank Engine",
        stats: ["Context Re-scoring", "Noise Elimination", "<1.2s Total Latency"],
        theme: { card: "bg-[#FFE14D] text-[#0D1233]", sub: "text-[#0D1233]/80", tag: "text-[#0D1233]", chip: "bg-[#0D1233]/10", icon: "bg-[#0D1233] text-white", num: "text-[#0D1233]", check: "text-[#0D1233]", badge: "border-[#0D1233]/40" },
    },
    {
        number: "04",
        icon: Layers,
        title: "LangGraph StateGraph & Checkpointer",
        tagline: "Stateful Reasoning & Ambiguity Detection",
        desc: "Orchestrates intent routing, quality-check loops, ambiguity detection, and persistent Postgres checkpointer thread memory for multi-turn conversations.",
        badge: "Postgres Checkpointer",
        stats: ["Intent Classification", "Ambiguity Check", "Multi-Turn Memory"],
        theme: { card: "bg-[#0D1233] text-white", sub: "text-white/75", tag: "text-[#FFE14D]", chip: "bg-white/10", icon: "bg-[#2433FF] text-white", num: "text-[#FFE14D]", check: "text-[#FFE14D]", badge: "border-white/30" },
    },
];

export function FeatureCardsSection() {
    return (
        <section className="px-5 py-16 sm:px-8 md:py-24">
            <div className="mx-auto max-w-5xl">
                <p className="text-sm font-bold text-[#2433FF]">Apple & Stripe Style Stacked Scroll</p>
                <h2 className={`mt-2 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight text-[#0D1233] sm:text-5xl`}>
                    Architected for Uncompromising Quality
                </h2>
                <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#0D1233]/70">
                    Scroll down to explore how DocuMind AI processes, reranks, and streams citation-backed answers.
                </p>

                <div className="relative mt-12 space-y-8 pb-8">
                    {features.map((f, idx) => {
                        const Icon = f.icon;
                        const t = f.theme;
                        return (
                            <div key={f.number} className="sticky top-6" style={{ zIndex: idx + 1 }}>
                                <article className={`rounded-[28px] p-8 sm:p-12 ${t.card}`}>
                                    <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                                        <div className="flex items-center gap-4">
                                            <span className={`text-5xl font-extrabold leading-none ${t.num}`}>{f.number}</span>
                                            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${t.icon}`}>
                                                <Icon className="h-6 w-6" />
                                            </span>
                                            <div>
                                                <h3 className={`text-xl font-extrabold sm:text-2xl`}>{f.title}</h3>
                                                <p className={`text-sm font-semibold ${t.tag}`}>{f.tagline}</p>
                                            </div>
                                        </div>
                                        <span className={`self-start rounded-full border-2 px-3 py-1 text-xs font-semibold ${t.badge}`}>{f.badge}</span>
                                    </div>

                                    <p className={`mt-6 max-w-3xl text-base leading-relaxed ${t.sub}`}>{f.desc}</p>

                                    <ul className="mt-6 flex flex-wrap gap-3">
                                        {f.stats.map((s) => (
                                            <li key={s} className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold ${t.chip}`}>
                                                <CheckCircle2 className={`h-4 w-4 ${t.check}`} />
                                                {s}
                                            </li>
                                        ))}
                                    </ul>
                                </article>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}