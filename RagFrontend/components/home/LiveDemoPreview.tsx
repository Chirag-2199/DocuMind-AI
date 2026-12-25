"use client";

import React, { useState, useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Bot, FileText, HelpCircle, Clock, Coins, CircleDollarSign } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const sampleScenarios = [
    {
        question: "What is the Q3 revenue and growth rate?",
        answer: "According to **Q3_Financial_Report.pdf**, the total revenue reached **$14.2M**, representing a **24.5% YoY growth** compared to Q3 2024.",
        sources: [{ title: "Q3_Financial_Report.pdf", page: 12 }],
        metrics: { time: "0.85s", tokens: "142 tokens", cost: "$0.000042" },
        needsClarification: false,
    },
    {
        question: "what about that one?",
        answer: "Could you please specify which document or financial metric you are referring to? (e.g., *Q3 Operating Expenses* or *Net Profit Margin*)",
        sources: [] as { title: string; page: number }[],
        metrics: { time: "0.42s", tokens: "45 tokens", cost: "$0.000012" },
        needsClarification: true,
    },
];

export function LiveDemoPreview() {
    const reduce = useReducedMotion();
    const [selectedIdx, setSelectedIdx] = useState(0);
    const [displayedAnswer, setDisplayedAnswer] = useState("");
    const [isTyping, setIsTyping] = useState(false);

    const scenario = sampleScenarios[selectedIdx];

    useEffect(() => {
        const fullText = scenario.answer;
        if (reduce) {
            setDisplayedAnswer(fullText);
            setIsTyping(false);
            return;
        }
        setIsTyping(true);
        setDisplayedAnswer("");
        let charIdx = 0;
        const interval = setInterval(() => {
            if (charIdx < fullText.length) {
                charIdx++;
                setDisplayedAnswer(fullText.slice(0, charIdx));
            } else {
                setIsTyping(false);
                clearInterval(interval);
            }
        }, 16);
        return () => clearInterval(interval);
    }, [selectedIdx, reduce, scenario.answer]);

    return (
        <section className="px-5 py-16 sm:px-8 md:py-24">
            <div className="mx-auto max-w-6xl">
                <p className="text-sm font-bold text-[#2433FF]">Live Product Preview</p>
                <h2 className={`mt-2 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight text-[#0D1233] sm:text-5xl`}>
                    See Real-Time Streaming & Citations
                </h2>
                <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#0D1233]/70">
                    Try sample prompts below to test SSE token streaming, FlashRank citations, and ambiguity detection in action.
                </p>

                <div className="mt-10 flex flex-wrap gap-3">
                    {sampleScenarios.map((sc, idx) => (
                        <button
                            key={sc.question}
                            type="button"
                            onClick={() => setSelectedIdx(idx)}
                            aria-pressed={selectedIdx === idx}
                            className={`rounded-full border-2 border-[#0D1233] px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433FF] ${selectedIdx === idx ? "bg-[#0D1233] text-white" : "text-[#0D1233] hover:bg-white"
                                }`}
                        >
                            Prompt #{idx + 1}: &ldquo;{sc.question}&rdquo;
                        </button>
                    ))}
                </div>

                <div className="mt-6 overflow-hidden rounded-[28px] bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0D1233] px-6 py-4 text-white sm:px-8">
                        <div className="flex items-center gap-2.5">
                            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#0FA968] motion-safe:animate-pulse" />
                            <span className={`text-base font-semibold`}>DocuMind AI Live Session</span>
                        </div>
                        <span className="rounded-md bg-white/10 px-2.5 py-1 text-xs font-semibold text-white/80">Model: Gemini 3.6 Flash</span>
                    </div>

                    <div className="space-y-6 p-6 sm:p-8">
                        <div className="flex justify-end">
                            <div className={`font-serif max-w-[85%] rounded-2xl rounded-tr-sm bg-[#2433FF] px-5 py-3 text-lg leading-relaxed text-white`}>
                                {scenario.question}
                            </div>
                        </div>

                        <div className="flex items-start gap-3.5">
                            <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFE14D] text-[#0D1233]">
                                <Bot className="h-4 w-4" />
                            </span>

                            <div className="min-w-0 flex-1 space-y-3">
                                {scenario.needsClarification && (
                                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE14D] px-3 py-1 text-xs font-bold text-[#0D1233]">
                                        <HelpCircle className="h-3.5 w-3.5" />
                                        Clarification requested
                                    </div>
                                )}

                                <div
                                    aria-live="polite"
                                    className={`font-serif rounded-2xl p-5 text-lg leading-relaxed text-[#0D1233] ${scenario.needsClarification ? "border-2 border-[#FFE14D] bg-[#FFE14D]/15" : "bg-[#E9ECFB]"
                                        }`}
                                >
                                    <ReactMarkdown
                                        remarkPlugins={[remarkGfm]}
                                        components={{ p: ({ children }) => <span>{children}</span>, strong: ({ children }) => <strong className="font-bold">{children}</strong> }}
                                    >
                                        {displayedAnswer}
                                    </ReactMarkdown>
                                    {isTyping && <span aria-hidden="true" className="ml-1 inline-block h-4 w-0.5 translate-y-0.5 bg-[#2433FF]" />}
                                </div>

                                {!isTyping && scenario.sources.length > 0 && (
                                    <motion.ul initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-wrap gap-2 pt-1">
                                        {scenario.sources.map((src) => (
                                            <li key={src.title} className="flex items-center gap-2 rounded-full bg-[#FFE14D] px-3.5 py-1.5 text-sm text-[#0D1233]">
                                                <FileText className="h-4 w-4" />
                                                <span>
                                                    <strong>{src.title}</strong> (Page {src.page})
                                                </span>
                                            </li>
                                        ))}
                                    </motion.ul>
                                )}

                                {!isTyping && (
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-wrap items-center gap-5 pt-1 text-xs font-semibold text-[#0D1233]/65">
                                        <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-[#2433FF]" /> {scenario.metrics.time}</span>
                                        <span className="flex items-center gap-1.5"><Coins className="h-3.5 w-3.5 text-[#2433FF]" /> {scenario.metrics.tokens}</span>
                                        <span className="flex items-center gap-1.5"><CircleDollarSign className="h-3.5 w-3.5 text-[#2433FF]" /> {scenario.metrics.cost}</span>
                                    </motion.div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}