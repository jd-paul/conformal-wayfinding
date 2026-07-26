import Image from "next/image"
import Link from "next/link"

import { Button } from "@/components/ui/button"

const timelineSteps = [
  {
    title: "Describe what you feel",
    body: "Patients start in plain language. No jargon, no forced checkboxes — just the symptoms and context that matter most.",
  },
  {
    title: "Answer targeted follow-ups",
    body: "Adaptive questioning focuses on the most useful next detail, narrowing uncertainty without exhausting the patient.",
  },
  {
    title: "See calibrated possibilities",
    body: "Conformal-prediction retrieval produces an explicit, confidence-bounded differential that keeps risk visible.",
  },
  {
    title: "Act on clear next steps",
    body: "Every path ends with transparent rationale, safety guidance, and a recommendation to escalate when needed.",
  },
]

const capabilities = [
  {
    title: "Plain-language intake",
    body: "Natural symptom descriptions are structured into a clinical case profile automatically.",
  },
  {
    title: "Targeted questioning",
    body: "Each follow-up is chosen to reduce diagnostic uncertainty as quickly as possible.",
  },
  {
    title: "Calibrated confidence",
    body: "Retrieval sets include explicit coverage bounds so users can reason about certainty, not just rank order.",
  },
  {
    title: "Transparent reasoning",
    body: "Conclusions link back to observed findings and retrieval evidence in human-readable form.",
  },
  {
    title: "Safety-first guardrails",
    body: "Escalation language and urgent-care prompts appear early whenever signals suggest higher risk.",
  },
  {
    title: "Built for iteration",
    body: "Designed to improve through evidence review, retrieval updates, and real-world evaluation loops.",
  },
]

const trustSignals = [
  {
    metric: "96%",
    label: "retrieval coverage",
    detail: "Confidence-calibrated result sets in prototype evaluations.",
  },
  {
    metric: "45s",
    label: "to first follow-up",
    detail: "Average time to the first targeted adaptive question.",
  },
  {
    metric: "7",
    label: "guided questions",
    detail: "Average number of prompts to reach a focused differential.",
  },
]

export default function LandingSixteenPage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-16 top-0 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute right-0 top-48 h-[24rem] w-[24rem] rounded-full bg-chart-2/10 blur-3xl" />
        <div className="absolute bottom-32 left-1/4 h-72 w-72 rounded-full bg-chart-4/10 blur-3xl" />
      </div>

      <section className="mx-auto w-full max-w-7xl px-6 pt-16 md:px-10 lg:pt-24">
        <div className="flex flex-col items-center text-center">
          <div className="inline-flex items-center rounded-full border border-border bg-card px-4 py-1 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Clinical wayfinding timeline
          </div>

          <h1 className="mt-8 max-w-3xl text-balance text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            From first symptom to focused direction.
          </h1>

          <p className="mt-5 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            First Opinion maps your health story step by step — turning uncertain symptoms into a
            calibrated differential diagnosis through adaptive questioning and transparent reasoning.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button asChild size="lg" className="rounded-full px-7 text-sm">
              <Link href="/">Launch assistant</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="rounded-full px-7 text-sm">
              <Link href="/tests">View prototype tests</Link>
            </Button>
          </div>
        </div>

        <div className="relative mt-14 w-full">
          <div className="absolute -inset-2 rounded-3xl bg-gradient-to-b from-primary/20 via-transparent to-transparent blur-2xl" />
          <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-2 shadow-2xl">
            <Image
              src="/landing/analog-liquid-v2.png"
              alt="First Opinion health navigation companion"
              width={1300}
              height={820}
              priority
              className="h-auto w-full rounded-2xl border border-border/70"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-4xl px-6 py-24 md:px-10">
        <div className="mb-12 flex flex-col items-center text-center">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">How it works</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">A timeline you can follow</h2>
        </div>

        <div className="relative">
          <div className="absolute left-5 top-0 h-full w-px bg-border md:left-1/2" />

          <ul className="relative space-y-8">
            {timelineSteps.map((step, index) => (
              <li key={step.title} className="relative md:grid md:grid-cols-[1fr_auto_1fr] md:gap-8">
                <div className={`hidden md:block ${index % 2 === 0 ? "md:text-right" : "md:order-3 md:text-left"}`}>
                  <div className="rounded-2xl border border-border/80 bg-muted/40 p-6">
                    <h3 className="text-lg font-semibold">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                  </div>
                </div>

                <div className="absolute left-5 top-0 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full border border-border bg-primary text-sm font-semibold text-primary-foreground md:relative md:left-auto md:top-auto md:translate-x-0 md:order-2">
                  {index + 1}
                </div>

                <div className="pl-14 md:hidden">
                  <div className="rounded-2xl border border-border/80 bg-muted/40 p-6">
                    <h3 className="text-lg font-semibold">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 py-24 md:px-10">
        <div className="mb-12 flex flex-col items-center text-center">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Platform capabilities</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Built for rigorous medical decision support</h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {capabilities.map((capability) => (
            <article
              key={capability.title}
              className="rounded-2xl border border-border/80 bg-muted/40 p-6"
            >
              <h3 className="text-lg font-semibold">{capability.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{capability.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 pb-24 md:px-10">
        <div className="rounded-3xl border border-border bg-muted/40 p-8 sm:p-10">
          <div className="mb-10 flex flex-col gap-3 text-center">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Clinical trust</p>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Transparent by design</h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {trustSignals.map((signal) => (
              <article
                key={signal.label}
                className="rounded-2xl border border-border/80 bg-background/70 p-6 text-center"
              >
                <p className="text-3xl font-semibold text-primary">{signal.metric}</p>
                <p className="mt-1 text-base font-medium">{signal.label}</p>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{signal.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 pb-24 md:px-10">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-8 sm:p-10 md:p-12">
          <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-primary/10 blur-2xl" />
          <div className="relative flex flex-col items-center gap-6 text-center md:flex-row md:items-end md:justify-between md:text-left">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Start the timeline</p>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Give patients a safer first step</h2>
              <p className="text-muted-foreground">
                Turn symptoms into a clear, evidence-aware path with an interface designed for modern health navigation.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="rounded-full px-7">
                <Link href="/">Start now</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-full px-7">
                <Link href="/test">Open sandbox</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
