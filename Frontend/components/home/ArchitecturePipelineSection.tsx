import React from "react";
import { User, Cpu, Database, Zap, Sparkles, ArrowRight } from "lucide-react";

const pipelineNodes = [
    { name: "User Query", sub: "FastAPI Route", icon: User },
    { name: "Intent Classifier", sub: "LangGraph Node", icon: Cpu },
    { name: "Pinecone + Postgres FTS", sub: "Reciprocal Rank Fusion", icon: Database },
    { name: "FlashRank Reranker", sub: "Top Candidate Scoring", icon: Zap },
    { name: "Gemini LLM", sub: "SSE Streaming", icon: Sparkles },
];

export function ArchitecturePipelineSection() {
    return (
        <section className="px-5 py-16 sm:px-8 md:py-24">
            <div className="mx-auto max-w-6xl rounded-[28px] bg-[#0D1233] p-8 text-white sm:p-12">
                <p className="text-sm font-bold text-[#FFE14D]">Engineering Architecture</p>
                <h2 className={`mt-2 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl`}>
                    Under the Hood Pipeline
                </h2>
                <p className="mt-4 max-w-2xl text-lg leading-relaxed text-white/70">
                    A multi-stage LangGraph StateGraph workflow built for latency, precision, and state persistence.
                </p>

                <ol className="mt-12 grid gap-4 md:grid-cols-5 md:gap-8">
                    {pipelineNodes.map(({ name, sub, icon: Icon }, idx) => {
                        const last = idx === pipelineNodes.length - 1;
                        return (
                            <li
                                key={name}
                                className={`relative flex flex-col items-start gap-5 rounded-2xl p-5 ${last ? "bg-[#FFE14D] text-[#0D1233]" : "bg-white/10"}`}
                            >
                                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${last ? "bg-[#0D1233] text-[#FFE14D]" : "bg-[#2433FF] text-white"}`}>
                                    <Icon className="h-5 w-5" />
                                </span>
                                <div>
                                    <p className={`text-lg font-semibold leading-snug`}>{name}</p>
                                    <p className={`mt-1 text-sm ${last ? "text-[#0D1233]/75" : "text-white/65"}`}>{sub}</p>
                                </div>
                                {!last && (
                                    <ArrowRight aria-hidden="true" className="absolute -right-6 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-[#FFE14D] md:block" />
                                )}
                            </li>
                        );
                    })}
                </ol>
            </div>
        </section>
    );
}