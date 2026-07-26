import Image from "next/image"
import Link from "next/link"

import { Button } from "@/components/ui/button"

const metrics = [
  {
    value: "96%",
    label: "retrieval coverage",
    detail: "Conformal prediction keeps result sets calibrated and explicit.",
  },
  {
    value: "45s",
    label: "to first follow-up",
    detail: "From plain-language symptom input to targeted questioning.",
  },
  {
    value: "7",
    label: "guided questions",
    detail: "Average interactions to a focused differential diagnosis.",
  },
]

const features = [
  {
    title: "Plain-language intake",
    body: "Patients describe symptoms naturally; the engine structures a clinical case profile.",
  },
  {
    title: "Adaptive questioning",
    body: "Each follow-up targets the most useful missing information instead of broad checklists.",
  },
  {
    title: "Calibrated confidence",
    body: "Conformal retrieval bounds uncertainty so teams reason about risk, not just rank.",
  },
  {
    title: "Transparent rationale",
    body: "Every output links back to observed findings and retrieval evidence.",
  },
  {
    title: "Safety-first design",
    body: "Urgent signals trigger clear escalation language toward in-person care.",
  },
  {
    title: "Built to evaluate",
    body: "Retrieval sets, question policies, and confidence bands improve with real-world review.",
  },
]

const trustSignals = [
  {
    metric: "3x",
    label: "faster DDx narrowing",
    detail: "Compared with static questionnaire flows in prototype evaluations.",
  },
  {
    metric: "100%",
    label: "traceable reasoning",
    detail: "Each conclusion connects to observed findings and evidence.",
  },
  {
    metric: "24/7",
    label: "available triage",
    detail: "First-opinion guidance before escalation to clinical review.",
  },
]

export default function LandingSeventeenPage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-0 h-[32rem] w-[32rem] -translate-x-1/2 rounded-full bg-primary/5" />
        <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-chart-2/10" />
      </div>

      <section className="mx-auto w-full max-w-7xl px-6 pt-16 md:px-10 md:pt-24">
        <div className="flex flex-col items-start gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center rounded-none border border-border bg-card px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Medical Wayfinding Platform
            </div>

            <h1 className="text-balance text-5xl font-bold tracking-tighter sm:text-6xl lg:text-7xl">
              First Opinion by the numbers.
            </h1>

            <p className="max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
              A health navigation companion that turns symptoms into a focused, evidence-aware differential diagnosis through calibrated questioning and retrieval.
            </p>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
              <Button asChild size="lg" className="rounded-none px-8 text-sm">
                <Link href="/">Launch assistant</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="rounded-none px-8 text-sm">
                <Link href="/tests">View prototype tests</Link>
              </Button>
            </div>
          </div>

          <div className="relative hidden shrink-0 lg:block">
            <div className="relative h-64 w-64 overflow-hidden rounded-full border-4 border-border bg-card shadow-2xl xl:h-72 xl:w-72">
              <Image
                src="/landing/analog-liquid-v3.png"
                alt="First Opinion health navigation companion"
                width={1300}
                height={820}
                priority
                className="h-full w-full object-cover"
              />
            </div>
            <div className="absolute -bottom-4 -left-10 rounded-none border border-border bg-card px-4 py-2 shadow-lg">
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Calibrated certainty</p>
              <p className="text-lg font-semibold">0.81 confidence band</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 py-16 md:px-10 md:py-24">
        <div className="grid gap-px border border-border bg-border md:grid-cols-3">
          {metrics.map((metric) => (
            <article
              key={metric.label}
              className="bg-background p-8 sm:p-10"
            >
              <p className="text-6xl font-bold tracking-tighter text-foreground sm:text-7xl">{metric.value}</p>
              <p className="mt-3 text-base font-semibold uppercase tracking-wide text-primary">{metric.label}</p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{metric.detail}</p>
            </article>
          ))}
        </div>

        <div className="mt-6 flex justify-center lg:hidden">
          <div className="relative h-56 w-56 overflow-hidden rounded-full border-4 border-border bg-card shadow-xl">
            <Image
              src="/landing/analog-liquid-v3.png"
              alt="First Opinion health navigation companion"
              width={1300}
              height={820}
              priority
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 py-16 md:px-10 md:py-24">
        <div className="mb-10 border-b border-border pb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Platform capabilities</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Built for rigorous medical decision support</h2>
        </div>
        <div className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <article key={feature.title} className="bg-card p-6">
              <h3 className="mb-2 text-lg font-semibold">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 py-16 md:px-10 md:py-24">
        <div className="border border-border bg-card p-8 sm:p-10">
          <div className="mb-10 border-b border-border pb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Clinical trust</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Transparent by design, measurable by default</h2>
          </div>
          <div className="grid gap-8 sm:grid-cols-3">
            {trustSignals.map((signal) => (
              <article key={signal.label} className="border-l-2 border-primary pl-6">
                <p className="text-4xl font-bold tracking-tight">{signal.metric}</p>
                <p className="mt-1 text-base font-semibold">{signal.label}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{signal.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 pb-24 md:px-10">
        <div className="border border-border bg-card p-8 sm:p-10 md:p-12">
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Ready to explore</p>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Give patients a safer first step toward diagnosis</h2>
              <p className="text-muted-foreground">
                Turn uncertainty into actionable next questions with an interface designed for modern medical guidance.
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
