"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Github } from "lucide-react";

/*
  DocuMind AI hero: self-contained design, independent of the old theme variables.
  Palette
    paper  #E9ECFB   page background
    ink    #0D1233   text
    cobalt #2433FF   primary action + answer panel
    marker #FFE14D   highlighter, used only for document passages
    white  #FFFFFF   document page
*/


const BRAND = "DocuMind AI";

const SOURCES = [
    {
        id: 1,
        file: "Annual_Report_2025.pdf",
        page: 34,
        quote: "Operating margin declined to 15.1% (2024: 18.4%), reflecting higher cloud hosting costs following the platform migration.",
    },
    {
        id: 2,
        file: "Annual_Report_2025.pdf",
        page: 36,
        quote: "A one-time restructuring charge of $12.4 million was recorded in the third quarter.",
    },
];

export function HeroSection() {
    const [active, setActive] = useState<number>(1);
    const activeSource = SOURCES.find((s) => s.id === active)!;

    const mark = (id: number, text: string) => (
        <mark
            onClick={() => setActive(id)}
            className={`cursor-pointer rounded-sm px-0.5 text-[#0D1233] transition-colors duration-200 ${active === id ? "bg-[#FFE14D]" : "bg-[#FFE14D]/35"
                }`}
        >
            {text}
        </mark>
    );

    const cite = (id: number) => (
        <button
            type="button"
            onClick={() => setActive(id)}
            aria-pressed={active === id}
            aria-label={`Show source ${id}`}
            className={`mx-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded px-1 align-middle text-[11px] font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE14D] ${active === id ? "bg-[#FFE14D] text-[#0D1233]" : "bg-white/20 text-white hover:bg-white/35"
                }`}
        >
            {id}
        </button>
    );

    return (
        <section className="bg-[#E9ECFB] px-5 py-14 text-[#0D1233] sm:px-8 md:py-20">
            <div className="mx-auto max-w-6xl">
                {/* Header band: headline left, actions right */}
                <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
                    <div>
                        <p className={`text-xl font-extrabold`}>{BRAND}</p>
                        <h1
                            className={`mt-4 max-w-3xl text-5xl font-extrabold leading-[0.98] tracking-[-0.03em] sm:text-6xl lg:text-7xl`}
                        >
                            Read less. Know where every answer comes from.
                        </h1>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row md:flex-col md:items-stretch">
                        <Link
                            href="/chat"
                            className="inline-flex items-center justify-between gap-6 rounded-full bg-[#2433FF] px-7 py-4 text-base font-bold text-white transition-colors hover:bg-[#0D1233] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433FF]"
                        >
                            Try it on a document
                            <ArrowRight className="h-5 w-5" />
                        </Link>
                        <a
                            href="https://github.com/Chirag-2199/DocuMind-AI"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-between gap-6 rounded-full border-2 border-[#0D1233] px-7 py-3.5 text-base font-bold transition-colors hover:bg-[#0D1233] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D1233]"
                        >
                            Browse the code
                            <Github className="h-5 w-5" />
                        </a>
                    </div>
                </div>

                {/* Workspace: document page + answer panel */}
                <div className="mt-12 grid overflow-hidden rounded-[28px] bg-[#0D1233] p-2 md:mt-16 lg:grid-cols-[1.1fr_1fr]">
                    {/* Document page */}
                    <article className="rounded-[22px] bg-white p-7 sm:p-10">
                        <div className="flex items-baseline justify-between text-xs font-semibold text-[#0D1233]/55">
                            <span>{activeSource.file}</span>
                            <span>Page {activeSource.page}</span>
                        </div>
                        <div className={`font-serif mt-6 space-y-5 text-[17px] leading-[1.75] text-[#0D1233]/80`}>
                            <p>
                                Financial review. Revenue grew 21% year over year, led by subscriptions and a
                                growing base of enterprise customers across all regions.
                            </p>
                            <p>
                                {mark(1, SOURCES[0].quote)} Gross margin was stable across the year, supported by
                                improved pricing in the second half.
                            </p>
                            <p>
                                Headcount ended the year at 1,180. Capital expenditure remained within the
                                planned range for the period.
                            </p>
                            <p>
                                {mark(2, SOURCES[1].quote)} Management does not expect the charge to recur.
                            </p>
                        </div>
                    </article>

                    {/* Q&A panel */}
                    <div className="flex flex-col justify-between gap-8 p-7 text-white sm:p-10">
                        <div>
                            <p className="text-sm font-semibold text-white/60">You asked</p>
                            <p className={`mt-2 text-2xl font-semibold leading-snug`}>
                                What drove the drop in operating margin last year?
                            </p>

                            <p className="mt-8 text-sm font-semibold text-white/60">{BRAND} answered</p>
                            <p className="mt-2 text-lg leading-relaxed text-white/95" aria-live="polite">
                                Operating margin fell from 18.4% to 15.1%, mainly because of higher cloud hosting
                                costs after the platform migration.{cite(1)} A one-time $12.4M restructuring
                                charge in Q3 added to the drop.{cite(2)}
                            </p>
                        </div>

                        <div className="rounded-2xl bg-[#2433FF] p-4">
                            <p className="text-sm font-semibold">
                                Source {active} · {activeSource.file}, page {activeSource.page}
                            </p>
                            <p className="mt-1 text-sm leading-relaxed text-white/80">
                                Select a number to see the passage highlighted on the page.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Plain-language capabilities */}
                <dl className="mt-10 grid gap-8 sm:grid-cols-3">
                    {[
                        ["Every answer has a source", "Each claim links to the page it was taken from."],
                        ["Finds what you mean", "Searches by keywords and by meaning, then keeps the best five passages."],
                        ["Answers as it writes", "Text streams in live, so you can start reading right away."],
                    ].map(([title, text]) => (
                        <div key={title} className="border-t-2 border-[#0D1233] pt-4">
                            <dt className={`text-lg font-semibold`}>{title}</dt>
                            <dd className="mt-1 text-[15px] leading-relaxed text-[#0D1233]/70">{text}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </section>
    );
}