import React from "react";
import { Cpu, Database, Layers, ShieldCheck, Zap } from "lucide-react";

const techStack = [
    { name: "Google Gemini", icon: Cpu },
    { name: "Pinecone Hybrid RAG", icon: Database },
    { name: "FlashRank Reranker", icon: Zap },
    { name: "LangGraph StateGraph", icon: Layers },
    { name: "Supabase Auth & RLS", icon: ShieldCheck },
];

export function TrustStrip() {
    return (
        <section className="px-5 py-6 sm:px-8" aria-label="Technology stack">
            <div className="mx-auto max-w-6xl border-y-2 border-[#0D1233] py-7">
                <p className="text-sm font-semibold text-[#0D1233]/60">Architected with Industry-Leading AI Frameworks</p>
                <ul className={`mt-4 flex flex-wrap gap-x-10 gap-y-4 text-lg font-extrabold text-[#0D1233]`}>
                    {techStack.map(({ name, icon: Icon }) => (
                        <li key={name} className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2433FF] text-white">
                                <Icon className="h-4 w-4" />
                            </span>
                            {name}
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}