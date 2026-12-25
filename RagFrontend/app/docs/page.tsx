import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Server, Database, Code, Terminal, Settings, Layers, ShieldCheck, Activity, Mail } from "lucide-react";
import { HealthStatus } from "@/components/HealthStatus";

/*
  DocuMind AI docs palette
    paper #E9ECFB   ink #0D1233   cobalt #2433FF   marker #FFE14D
*/

const TOC = [
    ["getting-started", "Getting Started"],
    ["architecture", "Architecture & Pipeline"],
    ["configuration", "Environment Configuration"],
    ["observability", "Observability & LangSmith"],
    ["deployment", "Deployment Guide"],
    ["support", "Support & Inquiries"],
];

const ARCH = [
    {
        icon: Code,
        title: "Frontend (Next.js 16)",
        items: [
            "App Router, Server Components & Suspense",
            "Tailwind CSS design system with Dark/Light theme",
            "SSE Streaming token reader with real-time UI updates",
            "SWR for client-side caching & optimistic mutations",
        ],
        card: "bg-white text-[#0D1233]", icon_c: "bg-[#2433FF] text-white", sub: "text-[#0D1233]/75", code: "[&_code]:bg-[#E9ECFB]",
    },
    {
        icon: Layers,
        title: "Backend (Modular FastAPI)",
        items: [
            <>7-layer architecture (<code className="rounded px-1 py-0.5 text-xs">app/api</code>, <code className="rounded px-1 py-0.5 text-xs">app/core</code>, <code className="rounded px-1 py-0.5 text-xs">app/services</code>)</>,
            "Document parsers (PDF with OCR, DOCX, PPTX, XLSX, CSV)",
            "FlashRank reranker for high-precision context filtering",
            "In-memory sliding-window rate limiter & query caching",
        ],
        card: "bg-[#2433FF] text-white", icon_c: "bg-[#FFE14D] text-[#0D1233]", sub: "text-white/85", code: "[&_code]:bg-white/20",
    },
    {
        icon: Database,
        title: "Storage & Vector Database",
        items: [
            "Pinecone Serverless Index (1024-dim Llama embeddings)",
            "Supabase PostgreSQL for full-text search & chat memory",
            "Supabase Storage for secure multi-format document hosting",
            "PostgresSaver checkpointer for LangGraph state persistence",
        ],
        card: "bg-[#FFE14D] text-[#0D1233]", icon_c: "bg-[#0D1233] text-white", sub: "text-[#0D1233]/80", code: "[&_code]:bg-[#0D1233]/10",
    },
    {
        icon: ShieldCheck,
        title: "Security & Auth",
        items: [
            "Supabase JWT token verification (HS256)",
            "User-isolated namespaces in Pinecone and PostgreSQL",
            "Cascade deletion across vector DB, storage bucket & SQL",
            "Strict 10MB file size boundary checks",
        ],
        card: "bg-[#0D1233] text-white", icon_c: "bg-[#FFE14D] text-[#0D1233]", sub: "text-white/75", code: "[&_code]:bg-white/15",
    },
];

const ENV_ROWS: [string, React.ReactNode][] = [
    ["GOOGLE_API_KEY", "Google Gemini API key for chat synthesis and generation"],
    ["PINECONE_API_KEY", "Pinecone vector database API key"],
    ["DATABASE_URL", "PostgreSQL connection string (Supabase)"],
    ["ALLOWED_ORIGINS", <>Comma-separated CORS origins (e.g. <code className="rounded bg-[#E9ECFB] px-1.5 py-0.5 font-mono text-xs">https://askdoc.dilip.website</code>)</>],
    ["GEMINI_MODEL", <>Active Gemini model (default: <code className="rounded bg-[#E9ECFB] px-1.5 py-0.5 font-mono text-xs">gemini-3.6-flash</code>)</>],
];

const NODES = ["classify_intent", "rephrase_query", "retrieve", "rerank", "grade_retrieval", "generate_answer"];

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

export default function Documentation() {
    return (
        <div className="flex min-h-screen flex-col justify-between bg-[#E9ECFB] font-serif text-[#0D1233] selection:bg-[#FFE14D] selection:text-[#0D1233]">
            {/* Navbar */}
            <header className="px-5 pt-5 sm:px-8">
                <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4" aria-label="Main">
                    <div className="flex items-center gap-5">
                        <Link href="/" aria-label="DocuMind AI home"><Logo /></Link>
                        <Link href="/" className="hidden items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline sm:flex">
                            <ArrowLeft className="h-4 w-4" />
                            Back to Home
                        </Link>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="hidden sm:block"><HealthStatus /></div>
                        <Link
                            href="/chat"
                            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0D1233] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#2433FF]"
                        >
                            Open Chat
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                </nav>
            </header>

            <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-12 px-5 py-12 sm:px-8 md:grid-cols-4">
                {/* Table of contents */}
                <aside className="sticky top-6 hidden h-fit md:col-span-1 md:block">
                    <nav aria-label="Table of contents" className="rounded-3xl bg-[#0D1233] p-6 text-white">
                        <p className="text-sm font-bold text-[#FFE14D]">Table of Contents</p>
                        <ol className="mt-4 space-y-3 text-sm font-medium">
                            {TOC.map(([id, label], i) => (
                                <li key={id}>
                                    <a href={`#${id}`} className="flex gap-2 text-white/75 transition-colors hover:text-[#FFE14D]">
                                        <span className="font-bold text-white/45">{i + 1}.</span>
                                        {label}
                                    </a>
                                </li>
                            ))}
                        </ol>
                    </nav>
                </aside>

                {/* Content */}
                <div className="col-span-1 space-y-20 md:col-span-3">
                    {/* Getting started */}
                    <section id="getting-started" className="scroll-mt-8 space-y-5">
                        <p className="inline-flex items-center gap-2 rounded-full bg-[#FFE14D] px-4 py-1.5 text-sm font-bold">
                            <Terminal className="h-4 w-4" />
                            Developer Guide
                        </p>
                        <h1 className="text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl">DocuMind AI Documentation</h1>
                        <p className="max-w-2xl text-lg leading-relaxed text-[#0D1233]/75">
                            DocuMind AI is a production-grade Retrieval-Augmented Generation (RAG) intelligence platform powered by Google Gemini, Pinecone vector search, Supabase PostgreSQL, and LangGraph.
                        </p>

                        <div className="overflow-hidden rounded-3xl bg-[#0D1233] text-white">
                            <div className="flex items-center gap-2 border-b border-white/15 px-6 py-4">
                                <Terminal className="h-5 w-5 text-[#FFE14D]" />
                                <h2 className="text-lg font-extrabold">Quick Start Command Line</h2>
                            </div>
                            <pre className="overflow-x-auto p-6 font-mono text-xs leading-relaxed text-white/90 sm:text-sm">
                                {`# 1. Clone the repository
git clone https://github.com/Chirag-2199/DocuMind-AI.git
cd RAG

# 2. Setup & Start Backend (FastAPI + LangGraph)
cd RagBackend
python -m venv venv
.\\venv\\Scripts\\activate   # On Linux/macOS: source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# 3. Setup & Start Frontend (Next.js 16 App Router)
cd ../RagFrontend
npm install
npm run dev`}
                            </pre>
                        </div>
                    </section>

                    {/* Architecture */}
                    <section id="architecture" className="scroll-mt-8 space-y-6">
                        <h2 className="flex items-center gap-3 text-4xl font-extrabold tracking-tight">
                            <Server className="h-8 w-8 text-[#2433FF]" />
                            System Architecture
                        </h2>
                        <p className="max-w-2xl text-lg text-[#0D1233]/75">
                            The application is decoupled into modular layers for maximum reliability, speed, and clean code organization:
                        </p>

                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                            {ARCH.map(({ icon: Icon, title, items, card, icon_c, sub, code }) => (
                                <article key={title} className={`space-y-4 rounded-3xl p-7 ${card}`}>
                                    <h3 className="flex items-center gap-3 text-xl font-extrabold">
                                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${icon_c}`}>
                                            <Icon className="h-5 w-5" />
                                        </span>
                                        {title}
                                    </h3>
                                    <ul className={`list-disc space-y-2 pl-5 text-sm leading-relaxed ${code} ${sub}`}>
                                        {items.map((it, i) => (<li key={i}>{it}</li>))}
                                    </ul>
                                </article>
                            ))}
                        </div>
                    </section>

                    {/* Configuration */}
                    <section id="configuration" className="scroll-mt-8 space-y-6">
                        <h2 className="flex items-center gap-3 text-4xl font-extrabold tracking-tight">
                            <Settings className="h-8 w-8 text-[#2433FF]" />
                            Environment Variables
                        </h2>

                        <div className="overflow-hidden rounded-3xl bg-white">
                            <div className="bg-[#2433FF] px-6 py-4 text-sm font-bold text-white">
                                Backend Configuration (<code className="font-mono">RagBackend/.env</code>)
                            </div>
                            <div className="overflow-x-auto p-3 sm:p-5">
                                <table className="w-full text-left text-sm">
                                    <tbody className="divide-y divide-[#0D1233]/10">
                                        {ENV_ROWS.map(([name, desc]) => (
                                            <tr key={name}>
                                                <th scope="row" className="whitespace-nowrap p-3 pr-6 align-top font-mono text-sm font-bold">{name}</th>
                                                <td className="p-3 text-[#0D1233]/75">{desc}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </section>

                    {/* Observability */}
                    <section id="observability" className="scroll-mt-8 space-y-5">
                        <h2 className="flex items-center gap-3 text-4xl font-extrabold tracking-tight">
                            <Activity className="h-8 w-8 text-[#2433FF]" />
                            Observability &amp; LangSmith
                        </h2>
                        <p className="max-w-2xl text-lg text-[#0D1233]/75">
                            DocuMind AI natively streams telemetry and trace metadata directly to LangSmith dashboards:
                        </p>
                        <div className="space-y-5 rounded-3xl bg-white p-7 text-sm">
                            <div>
                                <p className="font-bold">Traced Nodes</p>
                                <ul className="mt-2 flex flex-wrap gap-2">
                                    {NODES.map((n) => (
                                        <li key={n}><code className="rounded-md bg-[#FFE14D] px-2.5 py-1 font-mono text-xs font-semibold">{n}</code></li>
                                    ))}
                                </ul>
                            </div>
                            <div>
                                <p className="font-bold">Filterable Tags</p>
                                <ul className="mt-2 flex flex-wrap gap-2">
                                    {["session:{id}", "user:{id}", "askdoc-streaming"].map((t) => (
                                        <li key={t}><code className="rounded-md bg-[#E9ECFB] px-2.5 py-1 font-mono text-xs font-semibold">{t}</code></li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </section>

                    {/* Support */}
                    <section id="support" className="scroll-mt-8">
                        <div className="space-y-5 rounded-[28px] bg-[#2433FF] p-8 text-white sm:p-12">
                            <h2 className="flex items-center gap-3 text-4xl font-extrabold tracking-tight">
                                <Mail className="h-8 w-8 text-[#FFE14D]" />
                                Support &amp; Contact
                            </h2>
                            <p className="max-w-xl text-lg text-white/85">
                                Have questions, suggestions, or need help deploying DocuMind AI in your organization?
                            </p>
                            <a
                                href="mailto:chiragkumar2199@gmail.com"
                                className="inline-flex items-center gap-2 rounded-full bg-[#FFE14D] px-6 py-3 text-sm font-bold text-[#0D1233] transition-colors hover:bg-white"
                            >
                                <Mail className="h-4 w-4" />
                                chiragkumar2199@gmail.com
                            </a>
                        </div>
                    </section>
                </div>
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
                        <Link href="/evaluation" className="hover:text-[#FFE14D]">Evaluation Report</Link>
                        <Link href="/chat" className="hover:text-[#FFE14D]">Chat</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}