import Link from "next/link";
import { ArrowRight, Github, Globe, Linkedin } from "lucide-react";
import { HealthStatus } from "@/components/HealthStatus";
import { HeroSection } from "@/components/home/HeroSection";
import { TrustStrip } from "@/components/home/TrustStrip";
import { HowItWorksSection } from "@/components/home/HowItWorksSection";
import { FeatureCardsSection } from "@/components/home/FeatureCardsSection";
import { LiveDemoPreview } from "@/components/home/LiveDemoPreview";
import { ArchitecturePipelineSection } from "@/components/home/ArchitecturePipelineSection";
import { CtaBanner } from "@/components/home/CtaBanner";

/*
  DocuMind AI palette
    paper #E9ECFB   ink #0D1233   cobalt #2433FF   marker #FFE14D
*/


const NAV_LINKS = [
  { href: "/docs", label: "Documentation" },
  { href: "/evaluation", label: "Evaluation" },
  { href: "https://github.com/Chirag-2199/DocuMind-AI", label: "Source code", external: true },
];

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

export default function Home() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "DocuMind AI",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    description:
      "Enterprise-grade Retrieval-Augmented Generation (RAG) platform powered by Google Gemini and Pinecone.",
    author: { "@type": "Person", name: "Dilip Meghwal", url: "https://dilipmeghwal.in" },
  };

  return (
    <div className="flex min-h-screen flex-col font-serif bg-[#E9ECFB] text-[#0D1233] selection:bg-[#FFE14D] selection:text-[#0D1233]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Navbar */}
      <header className="px-5 pt-5 sm:px-8">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4" aria-label="Main">
          <Link href="/" aria-label="DocuMind AI home" className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2433FF]">
            <Logo />
          </Link>

          <ul className={`hidden items-center gap-7 text-[15px] font-semibold lg:flex`}>
            {NAV_LINKS.map((l) => (
              <li key={l.label}>
                {l.external ? (
                  <a href={l.href} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
                    {l.label}
                  </a>
                ) : (
                  <Link href={l.href} className="underline-offset-4 hover:underline">
                    {l.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block">
              <HealthStatus />
            </div>
            <Link
              href="/chat"
              className={`inline-flex h-10 items-center gap-2 rounded-full bg-[#0D1233] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#2433FF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433FF]`}
            >
              Open chat
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </nav>
      </header>

      <main className="flex-1">
        {/* 1. Hero */}
        <HeroSection />

        {/* 2. Trust strip */}
        <TrustStrip />

        {/* 3. How it works */}
        <HowItWorksSection />

        {/* 4. Feature cards */}
        <FeatureCardsSection />

        {/* 5. Live demo preview */}
        <LiveDemoPreview />

        {/* 6. Architecture pipeline */}
        <ArchitecturePipelineSection />

        {/* 7. CTA banner */}
        <CtaBanner />
      </main>

      {/* Footer */}
      <footer className="overflow-hidden bg-[#0D1233] px-5 pt-14 text-white sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              <Logo light />
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
                Upload documents, ask questions in plain language and get answers that point to the exact page they
                came from.
              </p>
            </div>

            <div>
              <h3 className={`text-base font-semibold`}>Project</h3>
              <ul className="mt-3 space-y-2 text-sm text-white/65">
                <li><a href="https://github.com/Chirag-2199/DocuMind-AI" target="_blank" rel="noopener noreferrer" className="hover:text-[#FFE14D]">Source code</a></li>
                <li><Link href="/chat" className="hover:text-[#FFE14D]">Live demo</Link></li>
                <li><Link href="/docs" className="hover:text-[#FFE14D]">Documentation</Link></li>
                <li><Link href="/evaluation" className="hover:text-[#FFE14D]">Evaluation report</Link></li>
              </ul>
            </div>

            <div>
              <h3 className={`text-base font-semibold`}>Developer</h3>
              <ul className="mt-3 space-y-2 text-sm text-white/65">
                <li>
                  <a href="https://dilipmeghwal.in" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[#FFE14D]">
                    <Globe className="h-4 w-4" /> Portfolio
                  </a>
                </li>
                <li>
                  <a href="https://github.com/DJ-InfinityCoder" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[#FFE14D]">
                    <Github className="h-4 w-4" /> GitHub
                  </a>
                </li>
                <li>
                  <a href="https://www.linkedin.com/in/dilipmeghwal13/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[#FFE14D]">
                    <Linkedin className="h-4 w-4" /> LinkedIn
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col justify-between gap-3 border-t border-white/15 pt-6 text-xs text-white/55 md:flex-row">
            <p>© 2026 DocuMind AI. Built by Chirag Kumar.</p>
            <div className="flex gap-6">
              <Link href="/privacy" className="hover:text-white">Privacy policy</Link>
              <Link href="/terms" className="hover:text-white">Terms of service</Link>
            </div>
          </div>

          <p
            aria-hidden="true"
            className={`mt-6 select-none whitespace-nowrap text-center text-[clamp(3rem,14vw,11rem)] font-extrabold leading-[0.8] tracking-tight text-[#2433FF] translate-y-[0.12em]`}
          >
            DocuMind AI
          </p>
        </div>
      </footer>
    </div>
  );
}