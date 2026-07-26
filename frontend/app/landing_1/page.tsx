import Image from "next/image"
import Link from "next/link"

import { Button } from "@/components/ui/button"

const workflowSteps = [
  {
    title: "Start with symptoms",
    description:
      "Patients describe what they feel in plain language, then the engine structures the initial case profile.",
  },
  {
    title: "Guide targeted questioning",
    description:
      "Adaptive follow-ups focus on the most useful next question instead of broad, exhausting checklists.",
  },
  {
    title: "Narrow to confident options",
    description:
      "Conformal retrieval keeps uncertainty explicit while reducing the differential to practical next actions.",
  },
]

const featureCards = [
  {
    title: "Retrieval with confidence bounds",
    body: "Conformal prediction keeps result sets calibrated so teams can reason about risk, not just rank order.",
  },
  {
    title: "Structured clinical memory",
    body: "Every interaction is transformed into a compact state that carries forward without losing key exclusions.",
  },
  {
    title: "Question quality controls",
    body: "The system prioritizes disambiguating prompts that reduce uncertainty the fastest.",
  },
  {
    title: "Human-readable rationale",
    body: "Outputs are formatted for clinicians and patients with transparent reasoning and clear caveats.",
  },
  {
    title: "Safety-first interaction design",
    body: "Risky paths surface caution language early and steer users toward urgent care when signals escalate.",
  },
  {
    title: "Built for iteration",
    body: "Designed to improve with evidence reviews, retrieval set updates, and real-world evaluation loops.",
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

export default function LandingOnePage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-20 top-0 h-80 w-80 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute right-0 top-32 h-[24rem] w-[24rem] rounded-full bg-chart-2/15 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-chart-4/15 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,transparent_0%,transparent_35%,var(--background)_100%)]" />
      </div>

      <section className="mx-auto grid w-full max-w-7xl gap-16 px-6 pb-24 pt-16 md:px-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pt-24">
        <div className="space-y-8">
          <div className="inline-flex items-center rounded-full border border-border bg-card px-4 py-1 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Medical Wayfinding Platform
          </div>

          <div className="space-y-5">
            <h1 className="max-w-2xl text-balance text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
              First-opinion clarity for uncertain clinical moments.
            </h1>
            <p className="max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
              A startup-grade diagnostic experience that helps people move from vague symptoms to a focused,
              evidence-aware differential diagnosis with confidence.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button asChild size="lg" className="rounded-full px-7 text-sm">
              <Link href="/">Launch assistant</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="rounded-full px-7 text-sm">
              <Link href="/tests">View prototype tests</Link>
            </Button>
          </div>

          <div className="grid max-w-xl grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
            <div className="rounded-xl border border-border/80 bg-card/70 p-4">
              <p className="text-2xl font-semibold">96%</p>
              <p className="text-sm text-muted-foreground">confidence-calibrated retrieval coverage</p>
            </div>
            <div className="rounded-xl border border-border/80 bg-card/70 p-4">
              <p className="text-2xl font-semibold">45s</p>
              <p className="text-sm text-muted-foreground">to first targeted follow-up question</p>
            </div>
            <div className="rounded-xl border border-border/80 bg-card/70 p-4">
              <p className="text-2xl font-semibold">7</p>
              <p className="text-sm text-muted-foreground">average guided questions per case</p>
            </div>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-2xl">
          <div className="absolute -inset-2 rounded-3xl bg-gradient-to-br from-primary/30 via-transparent to-chart-2/30 blur-2xl" />
          <div className="relative overflow-hidden rounded-3xl border border-border bg-card/85 p-3 shadow-2xl backdrop-blur">
            <Image
              src="/landing-showcase/first-opinion-analog-liquid-v5.png"
              alt="First Opinion medical wayfinding interface preview"
              width={1300}
              height={820}
              className="h-auto w-full rounded-2xl border border-border/70"
              priority
            />
          </div>
          <div className="absolute -bottom-6 -left-6 rounded-2xl border border-border bg-card/95 px-4 py-3 shadow-lg">
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Live confidence band</p>
            <p className="text-lg font-semibold">0.81 calibrated certainty</p>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 py-20 md:px-10">
        <div className="mb-10 flex flex-col gap-3">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">How it works</p>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">A focused path from symptoms to direction</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {workflowSteps.map((step, index) => (
            <article key={step.title} className="rounded-2xl border bg-card p-6">
              <p className="mb-4 inline-flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">
                {index + 1}
              </p>
              <h3 className="mb-3 text-xl font-semibold">{step.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{step.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 py-20 md:px-10">
        <div className="mb-10 flex flex-col gap-3">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Platform capabilities</p>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Built for rigorous medical decision support</h2>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featureCards.map((feature) => (
            <article key={feature.title} className="rounded-2xl border border-border/80 bg-card/70 p-6">
              <h3 className="mb-3 text-lg font-semibold">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 py-20 md:px-10">
        <div className="rounded-3xl border border-border bg-card/70 p-8 sm:p-10">
          <div className="mb-10 flex flex-col gap-3">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Clinical trust</p>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Transparent by design, measurable by default</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {trustSignals.map((signal) => (
              <article key={signal.label} className="rounded-2xl border border-border/80 bg-background/70 p-6">
                <p className="text-3xl font-semibold">{signal.metric}</p>
                <p className="mt-1 text-base font-medium">{signal.label}</p>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{signal.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 pb-24 md:px-10">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-r from-card to-secondary/50 p-8 sm:p-10 md:p-12">
          <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-primary/20 blur-2xl" />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Ready to explore</p>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Give patients a safer first step toward diagnosis</h2>
              <p className="text-muted-foreground">
                Turn uncertainty into actionable next questions with an interface designed for modern medical guidance.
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
