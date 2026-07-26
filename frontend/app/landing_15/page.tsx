import Image from "next/image"
import Link from "next/link"

import { Button } from "@/components/ui/button"

const editorialFeatures = [
  {
    kicker: "Plain-language intake",
    title: "Start with how it feels",
    body: "Patients describe symptoms in everyday words. The engine structures the case without forcing clinical vocabulary.",
  },
  {
    kicker: "Adaptive questioning",
    title: "Every follow-up counts",
    body: "Instead of exhaustive checklists, the system asks the one question most likely to reduce uncertainty.",
  },
  {
    kicker: "Calibrated confidence",
    title: "Know what you know",
    body: "Conformal retrieval keeps confidence bands explicit, so risk is visible rather than hidden behind a ranked list.",
  },
  {
    kicker: "Transparent reasoning",
    title: "See the path, not just the answer",
    body: "Each output links back to observed findings and retrieval evidence, formatted for clinicians and patients alike.",
  },
]

const trustSignals = [
  {
    metric: "3×",
    label: "faster differential narrowing",
    detail: "Versus static questionnaire flows in internal prototype evaluations.",
  },
  {
    metric: "100%",
    label: "traceable reasoning steps",
    detail: "Every conclusion maps back to findings and evidence.",
  },
  {
    metric: "24/7",
    label: "first-opinion triage",
    detail: "Always-available guidance before escalation to in-person review.",
  },
]

const navItems = ["Product", "Clinical", "Pricing", "Resources"]

export default function LandingFifteenPage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
      <div className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-10">
        <header className="sticky top-4 z-30 mb-8">
          <div className="rounded-2xl border border-border bg-background/85 px-4 py-3 shadow-lg backdrop-blur-sm sm:px-6">
            <nav className="flex items-center justify-between gap-4">
              <Link href="/" className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-chart-2" />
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

      {/* Hero — asymmetric magazine layout */}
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
                  src="/landing/ui-container.png"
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

      {/* Editorial feature grid */}
      <section className="mx-auto w-full max-w-7xl px-5 py-20 md:px-10 md:py-28">
        <div className="mb-12 flex flex-col gap-4 md:mb-16 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">How it works</p>
            <h2 className="max-w-2xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">
              Designed like a clinical conversation.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground md:text-base">
            First Opinion narrows uncertainty through adaptive questioning and conformal-prediction retrieval.
          </p>
        </div>

        <div className="grid gap-px bg-border md:grid-cols-2">
          {editorialFeatures.map((feature, index) => (
            <article
              key={feature.title}
              className="relative bg-background p-6 sm:p-8 lg:p-10"
            >
              <span className="absolute right-6 top-6 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground sm:right-8 sm:top-8">
                {String(index + 1).padStart(2, "0")}
              </span>
              <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                {feature.kicker}
              </p>
              <h3 className="mb-4 max-w-[18ch] text-2xl font-semibold tracking-tight sm:text-3xl">
                {feature.title}
              </h3>
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground md:text-base">
                {feature.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Trust / metrics strip */}
      <section className="mx-auto w-full max-w-7xl px-5 py-16 md:px-10 md:py-24">
        <div className="border-y border-border py-12 md:py-16">
          <div className="grid gap-10 md:grid-cols-3 md:gap-6">
            {trustSignals.map((signal) => (
              <article key={signal.label} className="flex flex-col gap-3">
                <p className="text-5xl font-semibold tracking-tight md:text-6xl">{signal.metric}</p>
                <p className="text-base font-medium">{signal.label}</p>
                <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">{signal.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto w-full max-w-7xl px-5 pb-24 md:px-10">
        <div className="relative overflow-hidden bg-secondary/40 p-8 sm:p-12 md:p-16">
          <div className="relative z-10 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">Ready to explore</p>
              <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">
                Give patients a safer first step.
              </h2>
              <p className="max-w-lg text-base leading-relaxed text-muted-foreground">
                Turn vague symptoms into actionable next questions with an interface built for modern medical guidance.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="rounded-none px-8">
                <Link href="/">Start now</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-none px-8">
                <Link href="/test">Open sandbox</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
