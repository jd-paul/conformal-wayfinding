import Image from "next/image"
import Link from "next/link"

import { Button } from "@/components/ui/button"

const metrics = [
  { value: "96%", label: "confidence-calibrated retrieval coverage" },
  { value: "45s", label: "to first targeted follow-up question" },
  { value: "7", label: "average guided questions per case" },
]

const workflowSteps = [
  {
    title: "Describe what you feel",
    description:
      "Patients enter symptoms in plain language. The system structures the case without forcing clinical terminology.",
  },
  {
    title: "Answer targeted follow-ups",
    description:
      "Adaptive questioning focuses on the most useful next signal, skipping the exhaustive checklists.",
  },
  {
    title: "See a focused differential",
    description:
      "Conformal retrieval keeps uncertainty explicit and narrows to practical next actions with clear rationale.",
  },
]

const featureCards = [
  {
    title: "Plain-language intake",
    body: "Symptoms become structured clinical input without requiring users to speak like a chart.",
  },
  {
    title: "Adaptive questioning",
    body: "Each follow-up is chosen to reduce uncertainty fastest, not to pad a template.",
  },
  {
    title: "Calibrated confidence",
    body: "Conformal prediction produces retrieval sets with explicit coverage guarantees.",
  },
  {
    title: "Transparent reasoning",
    body: "Every output links back to observed findings and retrieval evidence, readable by clinicians and patients.",
  },
  {
    title: "Safety-first design",
    body: "Escalation language and urgent-care prompts surface early when signals become concerning.",
  },
  {
    title: "Built for iteration",
    body: "Evidence reviews, retrieval updates, and evaluation loops are first-class parts of the workflow.",
  },
]

const trustSignals = [
  {
    metric: "3x",
    label: "faster DDx narrowing",
    detail: "Compared with static questionnaire flows in internal prototype evaluations.",
  },
  {
    metric: "100%",
    label: "traceable reasoning steps",
    detail: "Each conclusion links back to observed findings and retrieval evidence.",
  },
  {
    metric: "24/7",
    label: "always-available triage",
    detail: "Supports first-opinion guidance before escalation to in-person clinical review.",
  },
]

export default function LandingFourteenPage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-background text-foreground selection:bg-primary/20">
      {/* Ambient background glow */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-0 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-primary/10 blur-[96px]" />
        <div className="absolute bottom-0 left-1/4 h-80 w-80 rounded-full bg-secondary/20 blur-[80px]" />
        <div className="absolute right-1/4 top-1/3 h-96 w-96 rounded-full bg-primary/5 blur-[88px]" />
      </div>

      {/* Hero — center stage with glassmorphism image container */}
      <section className="relative mx-auto flex w-full max-w-7xl flex-col items-center px-6 pb-20 pt-20 text-center md:px-10 md:pt-28">
        <div className="inline-flex items-center rounded-full border border-border/70 bg-card/60 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground backdrop-blur-md">
          Medical Wayfinding Platform
        </div>

        <div className="mt-8 max-w-3xl space-y-6">
          <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
            Your first opinion, grounded and clear.
          </h1>
          <p className="mx-auto max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            First Opinion turns vague symptoms into a focused, evidence-aware differential through adaptive questioning
            and conformal-prediction retrieval.
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button asChild size="lg" className="rounded-full px-8 text-sm">
            <Link href="/">Launch assistant</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="rounded-full px-8 text-sm">
            <Link href="/tests">View prototype tests</Link>
          </Button>
        </div>

        {/* Big metric badges */}
        <div className="mt-12 grid w-full max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3">
          {metrics.map((m) => (
            <div
              key={m.label}
              className="flex flex-col items-center rounded-2xl border border-border/60 bg-card/50 p-6 backdrop-blur-md"
            >
              <p className="text-4xl font-semibold tracking-tight sm:text-5xl">{m.value}</p>
              <p className="mt-2 max-w-[16ch] text-sm leading-snug text-muted-foreground">{m.label}</p>
            </div>
          ))}
        </div>

        {/* Frosted center-stage image */}
        <div className="relative mt-16 w-full max-w-5xl">
          {/* Radial glow behind the container */}
          <div className="absolute -inset-10 -z-10 rounded-[3rem] bg-[radial-gradient(circle_at_center,color-mix(in_oklch,var(--primary)_12%,transparent)_0%,color-mix(in_oklch,var(--secondary)_8%,transparent)_45%,transparent_70%)]" />

          <div className="relative overflow-hidden rounded-[2.5rem] border border-border/40 bg-card/45 p-4 shadow-2xl backdrop-blur-2xl md:p-6">
            <Image
              src="/landing/analog-liquid-v5.png"
              alt="First Opinion health navigation companion"
              width={1300}
              height={820}
              priority
              className="h-auto w-full rounded-2xl border border-border/60 shadow-lg"
            />
          </div>

          {/* Floating glass badge */}
          <div className="absolute -bottom-5 left-1/2 z-10 w-max max-w-[90%] -translate-x-1/2 rounded-2xl border border-border/70 bg-card/80 px-5 py-3 shadow-xl backdrop-blur-xl">
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Live confidence band</p>
            <p className="text-base font-semibold">0.81 calibrated certainty</p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto w-full max-w-7xl px-6 py-24 md:px-10">
        <div className="mb-12 flex flex-col items-center gap-3 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">How it works</p>
          <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            A focused path from symptoms to direction
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {workflowSteps.map((step, index) => (
            <article
              key={step.title}
              className="rounded-2xl border border-border/60 bg-card/50 p-6 backdrop-blur-md"
            >
              <p className="mb-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">
                {index + 1}
              </p>
              <h3 className="mb-3 text-xl font-semibold">{step.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{step.description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto w-full max-w-7xl px-6 py-24 md:px-10">
        <div className="mb-12 flex flex-col items-center gap-3 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Platform capabilities</p>
          <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            Built for rigorous medical decision support
          </h2>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featureCards.map((feature) => (
            <article
              key={feature.title}
              className="rounded-2xl border border-border/60 bg-card/50 p-6 backdrop-blur-md"
            >
              <h3 className="mb-3 text-lg font-semibold">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Trust / metrics */}
      <section className="mx-auto w-full max-w-7xl px-6 py-24 md:px-10">
        <div className="rounded-3xl border border-border/60 bg-card/40 p-8 backdrop-blur-xl sm:p-12">
          <div className="mb-10 flex flex-col items-center gap-3 text-center">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Clinical trust</p>
            <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Transparent by design, measurable by default
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {trustSignals.map((signal) => (
              <article
                key={signal.label}
                className="rounded-2xl border border-border/60 bg-background/60 p-6 text-center backdrop-blur-md"
              >
                <p className="text-5xl font-semibold tracking-tight">{signal.metric}</p>
                <p className="mt-2 text-base font-medium">{signal.label}</p>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{signal.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto w-full max-w-7xl px-6 pb-24 md:px-10">
        <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-r from-card/70 to-secondary/40 p-8 text-center backdrop-blur-xl sm:p-12">
          <div className="absolute left-1/2 top-0 h-48 w-48 -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />
          <div className="relative mx-auto max-w-2xl space-y-5">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Ready to explore</p>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Give patients a safer first step toward diagnosis
            </h2>
            <p className="text-muted-foreground">
              Turn uncertainty into actionable next questions with an interface designed for modern medical guidance.
            </p>
            <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
              <Button asChild size="lg" className="rounded-full px-8">
                <Link href="/">Start now</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-full px-8">
                <Link href="/test">Open sandbox</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
