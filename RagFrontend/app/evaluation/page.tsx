"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, AlertCircle, Loader2, Play, Award, Target, Zap, ShieldCheck } from "lucide-react";
import { useSessions } from "@/lib/hooks";
import { evaluateSession, getSessionEvaluations, EvaluationItem } from "@/lib/api";
import { HealthStatus } from "@/components/HealthStatus";

/*
  DocuMind AI evaluation palette
    paper #E9ECFB   ink #0D1233   cobalt #2433FF   marker #FFE14D
    good #0FA968    warn #FFE14D  bad #E5384F
*/

function Logo({ light = false }: { light?: boolean }) {
    return (
        <span className={`inline-flex items-center gap-2.5 text-xl font-extrabold ${light ? "text-white" : "text-[#0D1233]"}`}>
            <span aria-hidden="true" className="relative h-7 w-7 rounded-md bg-[#2433FF]">
                <span className="absolute inset-x-1.5 top-[11px] h-2 rounded-sm bg-[#FFE14D]" />
            </span>
            DocuMind AI
        </span>
    );
}

export default function EvaluationPage() {
    const { sessions, isLoading: isSessionsLoading } = useSessions();
    const [selectedSessionId, setSelectedSessionId] = useState<string>("");
    const [evaluations, setEvaluations] = useState<EvaluationItem[]>([]);
    const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
    const [isFetchingEvals, setIsFetchingEvals] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    // Auto-select first session when loaded
    useEffect(() => {
        if (sessions && sessions.length > 0 && !selectedSessionId) {
            setSelectedSessionId(sessions[0].id);
        }
    }, [sessions, selectedSessionId]);

    // Fetch existing evaluations when session changes
    useEffect(() => {
        if (!selectedSessionId) return;

        let isMounted = true;
        setIsFetchingEvals(true);
        setError(null);

        getSessionEvaluations(selectedSessionId)
            .then((data) => {
                if (isMounted) {
                    setEvaluations(data);
                    setIsFetchingEvals(false);
                }
            })
            .catch((err) => {
                if (isMounted) {
                    console.error("Failed to fetch evaluations:", err);
                    setEvaluations([]);
                    setIsFetchingEvals(false);
                }
            });

        return () => {
            isMounted = false;
        };
    }, [selectedSessionId]);

    const handleRunEvaluation = async () => {
        if (!selectedSessionId) return;
        setIsEvaluating(true);
        setError(null);

        try {
            const data = await evaluateSession(selectedSessionId);
            setEvaluations(data);
        } catch (err: any) {
            console.error("Evaluation run failed:", err);
            setError(err.message || "Failed to execute evaluation suite.");
        } finally {
            setIsEvaluating(false);
        }
    };

    // Summary averages
    const totalCount = evaluations.length;
    const avg = (pick: (e: EvaluationItem) => number | null | undefined) =>
        totalCount > 0 ? Math.round(evaluations.reduce((acc, curr) => acc + (pick(curr) || 0), 0) / totalCount) : 0;
    const avgOverall = avg((e) => e.overall_score);
    const avgRelevance = avg((e) => e.relevance_score);
    const avgAccuracy = avg((e) => e.accuracy_score);
    const avgCompleteness = avg((e) => e.completeness_score);

    const getScoreBadge = (score: number | null) => {
        if (score === null || score === undefined) return <span className="text-[#0D1233]/50">N/A</span>;
        const tone =
            score >= 80 ? "bg-[#0FA968] text-white" : score >= 60 ? "bg-[#FFE14D] text-[#0D1233]" : "bg-[#E5384F] text-white";
        return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${tone}`}>{score}%</span>;
    };

    const SUMMARY = [
        { icon: Award, value: avgOverall, label: "Overall RAG Score", card: "bg-[#2433FF] text-white", chip: "bg-[#FFE14D] text-[#0D1233]", sub: "text-white/80" },
        { icon: Target, value: avgRelevance, label: "Relevance Score", card: "bg-white text-[#0D1233]", chip: "bg-[#2433FF] text-white", sub: "text-[#0D1233]/65" },
        { icon: ShieldCheck, value: avgAccuracy, label: "Faithfulness", card: "bg-[#FFE14D] text-[#0D1233]", chip: "bg-[#0D1233] text-white", sub: "text-[#0D1233]/75" },
        { icon: Zap, value: avgCompleteness, label: "Completeness", card: "bg-[#0D1233] text-white", chip: "bg-[#FFE14D] text-[#0D1233]", sub: "text-white/70" },
    ];

    return (
        <div className="flex min-h-screen flex-col justify-between bg-[#E9ECFB] font-serif text-[#0D1233] selection:bg-[#FFE14D] selection:text-[#0D1233]">
            {/* Navbar */}
            <header className="px-5 pt-5 sm:px-8">
                <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4" aria-label="Main">
                    <div className="flex items-center gap-5">
                        <Link href="/" aria-label="DocuMind AI home"><Logo /></Link>
                        <Link href="/chat" className="hidden items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline sm:flex">
                            <ArrowLeft className="h-4 w-4" />
                            Back to Chat
                        </Link>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="hidden sm:block"><HealthStatus /></div>
                        <Link
                            href="/"
                            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0D1233] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#2433FF]"
                        >
                            Home
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                </nav>
            </header>

            <main className="mx-auto w-full max-w-6xl flex-1 space-y-10 px-5 py-12 sm:px-8">
                {/* Title and controls */}
                <section className="space-y-8">
                    <div className="max-w-3xl">
                        <p className="inline-flex items-center gap-2 rounded-full bg-[#FFE14D] px-4 py-1.5 text-sm font-bold">
                            <Award className="h-4 w-4" />
                            Automated Quality Benchmark
                        </p>
                        <h1 className="mt-4 text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl">LLM Judge RAG Evaluation</h1>
                        <p className="mt-4 text-lg leading-relaxed text-[#0D1233]/75">
                            Run automated Gemini LLM Judge evaluations to benchmark relevance, accuracy, and completeness across documents.
                        </p>
                    </div>

                    <div className="flex flex-col items-stretch gap-3 rounded-3xl bg-[#0D1233] p-4 sm:flex-row sm:items-center">
                        <select
                            aria-label="Select a session to evaluate"
                            className="min-w-0 flex-1 cursor-pointer rounded-xl border-2 border-white/25 bg-white px-4 py-3 font-sans text-sm font-semibold text-[#0D1233] focus:outline-none focus:ring-4 focus:ring-[#FFE14D]/50 disabled:cursor-not-allowed disabled:opacity-60"
                            value={selectedSessionId}
                            onChange={(e) => setSelectedSessionId(e.target.value)}
                            disabled={isSessionsLoading || isEvaluating}
                        >
                            {isSessionsLoading ? (
                                <option>Loading sessions...</option>
                            ) : sessions && sessions.length > 0 ? (
                                sessions.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.title} ({s.id.slice(0, 8)})
                                    </option>
                                ))
                            ) : (
                                <option value="">No sessions available</option>
                            )}
                        </select>

                        <button
                            onClick={handleRunEvaluation}
                            disabled={!selectedSessionId || isEvaluating}
                            className="flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#FFE14D] px-7 py-3 text-sm font-bold text-[#0D1233] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isEvaluating ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    <span>Evaluating...</span>
                                </>
                            ) : (
                                <>
                                    <Play className="h-4 w-4 fill-current" />
                                    <span>Run Evaluation</span>
                                </>
                            )}
                        </button>
                    </div>
                </section>

                {error && (
                    <div role="alert" className="flex items-center gap-3 rounded-2xl border-2 border-[#E5384F] bg-white p-4 text-sm font-semibold text-[#B0172F]">
                        <AlertCircle className="h-5 w-5 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {/* Score summary */}
                <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-label="Score summary">
                    {SUMMARY.map(({ icon: Icon, value, label, card, chip, sub }) => (
                        <div key={label} className={`flex min-h-[170px] flex-col justify-between rounded-3xl p-6 ${card}`}>
                            <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${chip}`}>
                                <Icon className="h-5 w-5" />
                            </span>
                            <div>
                                <div className="text-5xl font-extrabold leading-none tracking-tight">{totalCount > 0 ? `${value}%` : "--"}</div>
                                <div className={`mt-2 text-sm font-semibold ${sub}`}>{label}</div>
                            </div>
                        </div>
                    ))}
                </section>

                {/* Results table */}
                <section>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-3xl font-extrabold tracking-tight">Benchmark Question Results</h2>
                        {isFetchingEvals && (
                            <span className="flex items-center gap-1.5 text-sm font-semibold text-[#0D1233]/65">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Loading evaluation history...
                            </span>
                        )}
                    </div>

                    <div className="overflow-x-auto rounded-3xl bg-white">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-[#0D1233] text-xs text-white">
                                <tr>
                                    <th scope="col" className="p-4 font-bold">Benchmark Query</th>
                                    <th scope="col" className="p-4 font-bold">RAG Answer Preview</th>
                                    <th scope="col" className="p-4 font-bold">Scores (Rel / Acc / Comp)</th>
                                    <th scope="col" className="p-4 font-bold">Overall Score</th>
                                    <th scope="col" className="p-4 font-bold">Judge Feedback</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#0D1233]/10">
                                {evaluations.length > 0 ? (
                                    evaluations.map((item, idx) => (
                                        <tr key={item.id || idx} className="transition-colors hover:bg-[#E9ECFB]/60">
                                            <td className="max-w-xs p-4 align-top font-bold">{item.question}</td>
                                            <td className="max-w-sm p-4 align-top text-[#0D1233]/70">
                                                <p className="line-clamp-2">{item.rag_answer || "No response generated"}</p>
                                            </td>
                                            <td className="space-y-1.5 p-4 align-top text-xs font-semibold">
                                                <div className="flex items-center gap-2">Rel: {getScoreBadge(item.relevance_score)}</div>
                                                <div className="flex items-center gap-2">Acc: {getScoreBadge(item.accuracy_score)}</div>
                                                <div className="flex items-center gap-2">Comp: {getScoreBadge(item.completeness_score)}</div>
                                            </td>
                                            <td className="p-4 align-top font-bold">{getScoreBadge(item.overall_score)}</td>
                                            <td className="max-w-xs p-4 align-top text-xs text-[#0D1233]/70">
                                                {item.feedback || "Satisfactory RAG quality."}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={5} className="p-10 text-center text-[#0D1233]/70">
                                            {isEvaluating ? (
                                                <div className="flex flex-col items-center gap-3">
                                                    <Loader2 className="h-6 w-6 animate-spin text-[#2433FF]" />
                                                    <span className="font-semibold">Running Gemini LLM Judge evaluations...</span>
                                                </div>
                                            ) : (
                                                <div className="space-y-2">
                                                    <p className="text-lg font-extrabold text-[#0D1233]">No evaluation data for this session yet.</p>
                                                    <p className="text-sm">Select a session above and click <strong>&quot;Run Evaluation&quot;</strong> to generate benchmark scores.</p>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Methodology */}
                <section className="flex gap-4 rounded-3xl border-2 border-[#0D1233] p-6">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFE14D]">
                        <AlertCircle className="h-5 w-5" />
                    </span>
                    <div className="space-y-1.5">
                        <h3 className="text-lg font-extrabold">LLM Judge Evaluation Methodology</h3>
                        <p className="text-base leading-relaxed text-[#0D1233]/75">
                            The evaluation engine executes gold-standard benchmark queries against your uploaded documents using DocuMind AI RAG retrieval (Pinecone + Supabase Postgres full-text search + FlashRank reranking). Gemini acts as an independent judge, scoring faithfulness to source documents, relevance to the query, and completeness.
                        </p>
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className="bg-[#0D1233] px-5 py-10 text-white sm:px-8">
                <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
                    <div className="space-y-2">
                        <Logo light />
                        <p className="text-xs text-white/55">© 2026 DocuMind AI. Built by Chirag Kumar.</p>
                    </div>
                    <div className="flex flex-wrap gap-6 text-sm text-white/70">
                        <Link href="/privacy" className="hover:text-[#FFE14D]">Privacy Policy</Link>
                        <Link href="/terms" className="hover:text-[#FFE14D]">Terms of Service</Link>
                        <Link href="/docs" className="hover:text-[#FFE14D]">Documentation</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}