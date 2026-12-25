import React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, FileText, Lock } from "lucide-react";

export function CtaBanner() {
    return (
        <section className="px-5 pb-16 pt-8 sm:px-8 md:pb-24">
            <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[28px] bg-[#2433FF] p-8 text-white sm:p-14">
                <FileText aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-72 w-72 text-[#FFE14D] opacity-20" />

                <div className="relative max-w-3xl">
                    <p className="inline-flex items-center gap-2 rounded-full bg-[#FFE14D] px-4 py-1.5 text-sm font-bold text-[#0D1233]">
                        <Sparkles className="h-4 w-4" />
                        Ready to Unlock Your Documents?
                    </p>

                    <h2 className={`mt-6 text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl`}>
                        Try DocuMind AI on Your Own Documents Now
                    </h2>

                    <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/85">
                        Upload your PDF, DOCX, XLSX, PPTX, or CSV files and start asking questions in seconds with zero setup.
                    </p>

                    <Link
                        href="/chat"
                        className={`mt-8 inline-flex items-center gap-3 rounded-full bg-[#FFE14D] px-9 py-4 text-lg font-semibold text-[#0D1233] transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}
                    >
                        Start Chatting
                        <ArrowRight className="h-5 w-5" />
                    </Link>

                    <p className="mt-6 flex items-center gap-2 text-sm font-medium text-white/80">
                        <Lock className="h-4 w-4" />
                        User-scoped Supabase Row-Level Security Enabled
                    </p>
                </div>
            </div>
        </section>
    );
}