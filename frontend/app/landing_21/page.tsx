import Image from "next/image"
import Link from "next/link"

import { Button } from "@/components/ui/button"

// Content follows "Content for landing page.md" (Obsidian handoff brief).
// Hero is kept verbatim from landing_15 as requested.
// GIFs are rendered with `unoptimized` so next/image serves the animated
// file as-is (muted/loop/autoplay are intrinsic to the GIF format).
const HERO_IMAGE = "/landing/ui-container.png" // TODO: "graph-view-showcase.gif" per the brief
const NHS_QUESTIONNAIRE_IMAGE = "/landing/nhs-questionnaire.png"
const PRODUCT_DEMO_IMAGE = "/landing/product-demo.png"
const CHAT_SCROLLING_GIF = "/landing/chat-scrolling.gif"
const GRAPH_VIEW_IMAGE = "/landing/graph-view.png"

const howItWorks = [
  {
    title: "It listens",
    body: "Re-reads the whole conversation every turn; contradictions get caught.",
  },
  {
    title: "It thinks like a specialist",
    body: "30,000+ symptom facts, 41,000 case summaries, 4,000+ conditions; deny a hallmark symptom and that disease collapses.",
  },
  {
    title: "It asks the one question that splits the field",
    body: "Never re-asks, never guesses.",
  },
]

// Only these four stats are approved claims (per the brief).
const proofStats = [
  { metric: "10×", label: "more accurate than a raw LLM" },
  { metric: "4,000+", label: "conditions" },
  { metric: "~75%", label: "less retrieval volume" },
  { metric: "fraction of a penny", label: "per consult" },
]

// Table 1 (System Accuracy), overall rows — experiments/tables/FINAL_TABLES.md.
// 206 simulated patient dialogues across ophthalmology, cardiology,
// oncology and nephrology.
const systemAccuracy = [
  {
    system: "First Opinion (MRD-RAG + CP)",
    top1: 49.5,
    top5: 60.7,
    meanTurns: "4.3 ± 1.9",
    highlight: true,
  },
  {
    system: "MRD-RAG (no conformal filter)",
    top1: 40.0,
    top5: 56.0,
    meanTurns: "5.5 ± 1.0",
    highlight: false,
  },
  {
    system: "LLM only (no retrieval)",
    top1: 5.0,
    top5: 5.0,
    meanTurns: "3.4 ± 0.9",
    highlight: false,
  },
]

const navItems = ["Product", "Clinical", "Pricing", "Resources"]

export default function LandingTwentyOnePage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
      <div className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-10">
        <header className="sticky top-4 z-30 mb-8">
          <div className="rounded-2xl border border-border bg-background/85 px-4 py-3 shadow-lg backdrop-blur-sm sm:px-6">
            <nav className="flex items-center justify-between gap-4">
              <Link href="/" className="inline-flex items-center gap-2">
                <span className="relative h-6 w-6 overflow-hidden rounded-md">
                  <Image
                    src="/icon.svg"
                    alt="First Opinion"
                    fill
                    className="object-contain"
                    priority
                  />
                </span>
                <span className="text-sm font-semibold tracking-[0.14em]">FIRST OPINION</span>
              </Link>
              <ul className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
                {navItems.map((item) => (
                  <li key={item}>
                    <a className="transition-colors hover:text-foreground" href="#">
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
              <Button asChild size="sm" className="rounded-lg">
                <Link href="/">Book Demo</Link>
              </Button>
            </nav>
          </div>
        </header>
      </div>

      {/* Hero — kept from landing_15, unchanged */}
      <section className="relative mx-auto w-full max-w-[1600px] px-5 pb-16 pt-14 md:px-10 md:pb-24 md:pt-20 lg:pt-24">
        <div className="relative grid grid-cols-1 gap-8 lg:grid-cols-12 lg:grid-rows-[auto_auto] lg:gap-6">
          {/* Oversized headline breaks the grid */}
          <div className="relative z-20 lg:col-span-8 lg:col-start-1 lg:row-start-1">
            <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
              First Opinion — Medical Wayfinding
            </p>
            <h1 className="max-w-[14ch] text-balance text-[clamp(3rem,9vw,7.5rem)] font-semibold leading-[0.92] tracking-[-0.04em]">
              Symptom to direction.
            </h1>
          </div>

          {/* Editorial caption block */}
          <div className="relative z-30 flex flex-col justify-end lg:col-span-3 lg:col-start-10 lg:row-start-1">
            <p className="text-pretty text-lg leading-snug text-foreground/90 md:text-xl">
              A health navigation companion that turns uncertain symptoms into a focused, evidence-aware differential diagnosis.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button asChild size="lg" className="rounded-none px-7 text-sm">
                <Link href="/">Launch assistant</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="rounded-none px-7 text-sm">
                <Link href="/tests">View prototype tests</Link>
              </Button>
            </div>
          </div>

          {/* Image overlaps a dark panel */}
          <div className="relative z-10 mt-6 lg:col-span-11 lg:col-start-2 lg:row-start-2 lg:mt-8">
            <div className="relative">
              {/* Dark panel behind image */}
              <div className="absolute left-0 top-[18%] z-0 h-[82%] w-full bg-secondary/60 md:top-[12%] md:h-[88%]" />
              <div className="relative z-10 px-0 md:px-12 lg:px-20">
                <Image
                  src={HERO_IMAGE}
                  alt="First Opinion health navigation companion"
                  width={1300}
                  height={820}
                  priority
                  className="h-auto w-full border border-border shadow-2xl"
                />
              </div>
              {/* Editorial caption */}
              <div className="absolute bottom-4 left-4 z-20 max-w-xs bg-background/90 p-4 backdrop-blur md:bottom-8 md:left-8 md:max-w-sm md:p-5 lg:bottom-12 lg:left-12">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Interface detail</p>
                <p className="text-sm leading-relaxed text-foreground/90">
                  The companion surfaces calibrated confidence and transparent rationale alongside every suggested next step.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* The problem — one line, side-by-side contrast */}
      <section className="mx-auto w-full max-w-7xl px-5 py-20 md:px-10 md:py-28">
        <div className="mb-12 flex flex-col gap-4 md:mb-16 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">The problem</p>
            <h2 className="max-w-2xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">
              Fixed questions, fixed blind spots.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground md:text-base">
            NHS 111 online asks 8–22 fixed questions. It over-triages the worried well and still misses the edge cases.
          </p>
        </div>

        <div className="grid gap-px bg-border md:grid-cols-2">
          <figure className="relative bg-background p-6 sm:p-8">
            <Image
              src={NHS_QUESTIONNAIRE_IMAGE}
              alt="NHS 111 online questionnaire"
              width={1920}
              height={1080}
              loading="lazy"
              className="h-auto w-full border border-border"
            />
            <figcaption className="mt-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              NHS 111 online — the fixed questionnaire
            </figcaption>
          </figure>
          <figure className="relative bg-background p-6 sm:p-8">
            <Image
              src={PRODUCT_DEMO_IMAGE}
              alt="First Opinion product demo"
              width={1920}
              height={1080}
              loading="lazy"
              className="h-auto w-full border border-border"
            />
            <figcaption className="mt-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              First Opinion — an adaptive conversation
            </figcaption>
          </figure>
        </div>
      </section>

      {/* How it works — three bullets, no more */}
      <section className="mx-auto w-full max-w-7xl px-5 py-16 md:px-10 md:py-24">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">How it works</p>
            <h2 className="mb-10 max-w-md text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
              An interview, not a form.
            </h2>
            <div className="flex flex-col gap-8">
              {howItWorks.map((item, index) => (
                <article key={item.title} className="flex gap-6 border-t border-border pt-6">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="mb-2 text-xl font-semibold tracking-tight sm:text-2xl">{item.title}</h3>
                    <p className="max-w-md text-sm leading-relaxed text-muted-foreground md:text-base">{item.body}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
          <div className="relative self-start">
            <Image
              src={CHAT_SCROLLING_GIF}
              alt="The adaptive interview in progress"
              width={594}
              height={480}
              loading="lazy"
              unoptimized
              className="h-auto w-full border border-border shadow-2xl"
            />
          </div>
        </div>
      </section>

      {/* Proof — single stat row */}
      <section className="mx-auto w-full max-w-7xl px-5 py-16 md:px-10 md:py-24">
        <div className="border-y border-border py-12 md:py-16">
          <div className="grid gap-10 sm:grid-cols-2 md:grid-cols-4 md:gap-6">
            {proofStats.map((stat) => (
              <article key={stat.label} className="flex flex-col gap-3">
                <p className="text-4xl font-semibold tracking-tight md:text-5xl">{stat.metric}</p>
                <p className="text-base font-medium">{stat.label}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Results — Table 1: System Accuracy (overall rows) */}
      <section className="mx-auto w-full max-w-7xl px-5 py-16 md:px-10 md:py-24">
        <div className="mb-12 flex flex-col gap-4 md:mb-16 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">The results</p>
            <h2 className="max-w-2xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">
              Measured, not promised.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground md:text-base">
            Top-1 accuracy across 206 simulated patient dialogues in four specialties, against two ablated baselines.
          </p>
        </div>

        <div className="flex flex-col gap-8">
          {systemAccuracy.map((row) => (
            <article key={row.system} className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className={`text-base font-medium ${row.highlight ? "" : "text-muted-foreground"}`}>
                  {row.system}
                </p>
                <p className="text-sm text-muted-foreground">
                  Top-5 {row.top5.toFixed(1)}% · {row.meanTurns} mean turns
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="h-3 w-full bg-secondary/60">
                  <div
                    className={`h-full ${row.highlight ? "bg-chart-2" : "bg-muted-foreground/40"}`}
                    style={{ width: `${row.top1}%` }}
                  />
                </div>
                <p className={`w-16 shrink-0 text-right text-2xl font-semibold tracking-tight ${row.highlight ? "" : "text-muted-foreground"}`}>
                  {row.top1.toFixed(1)}%
                </p>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-8 text-xs leading-relaxed text-muted-foreground">
          Top-1 accuracy: the correct condition ranked first at the point of convergence. Specialties: ophthalmology, cardiology, oncology, nephrology.
        </p>
      </section>

      {/* Safety — one line, with the referral screenshot */}
      <section className="mx-auto w-full max-w-7xl px-5 py-16 md:px-10 md:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="relative order-2 lg:order-1">
            <Image
              src={GRAPH_VIEW_IMAGE}
              alt="Graph view showing a referral recommendation"
              width={446}
              height={887}
              loading="lazy"
              className="mx-auto h-auto w-full max-w-sm border border-border shadow-2xl"
            />
          </div>
          <div className="order-1 lg:order-2">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">Safety</p>
            <h2 className="mb-6 max-w-md text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
              Safe referral is the default, not the failure.
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground md:text-base">
              When the evidence isn&apos;t conclusive, it says so — and hands the patient to a clinician with a structured summary.
            </p>
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="mx-auto w-full max-w-7xl px-5 pb-24 md:px-10">
        <div className="relative overflow-hidden bg-secondary/40 p-8 sm:p-12 md:p-16">
          <div className="relative z-10 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">Built for the NHS reality</p>
              <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">
                Fewer unnecessary appointments. Fewer missed edge cases.
              </h2>
              <p className="max-w-lg text-base leading-relaxed text-muted-foreground">
                A structured handoff when a human is needed.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="rounded-none px-8">
                <Link href="/">Request a demo</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
