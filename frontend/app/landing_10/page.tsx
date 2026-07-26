import Link from 'next/link'

import { Button } from '@/components/ui/button'

const benefits = [
  {
    title: 'Faster Clinical Alignment',
    detail:
      'Give every triage conversation a consistent structure so teams reach the same decision path, faster.',
  },
  {
    title: 'Explainable Confidence',
    detail:
      'Confidence scores are tied to retrieved evidence, making each narrowing step easy to inspect and defend.',
  },
  {
    title: 'Safer Differential Narrowing',
    detail:
      'Conformal thresholds reduce premature certainty and keep dangerous alternatives visible longer.',
  },
  {
    title: 'Built for Iterative Interviews',
    detail:
      'Guide the next best patient question based on current uncertainty, not static scripts.',
  },
  {
    title: 'Operationally Lightweight',
    detail:
      'Run inside your existing workflow with no heavy front-office retraining or platform migration.',
  },
  {
    title: 'Research-Ready Audit Trail',
    detail:
      'Every question, retrieval, and rank shift is captured for evaluation, QA, and publication workflows.',
  },
]

const roadmap = [
  {
    label: 'Step 01',
    title: 'Ingest Clinical Context',
    detail:
      'Load symptom narratives, exclusions, and prior signals into a shared context map for retrieval.',
  },
  {
    label: 'Step 02',
    title: 'Retrieve With Coverage Guarantees',
    detail:
      'Use conformal prediction to keep candidate sets calibrated while evidence accumulates.',
  },
  {
    label: 'Step 03',
    title: 'Ask the Highest-Value Question',
    detail:
      'Prioritize prompts that maximally separate remaining diagnoses and shrink uncertainty.',
  },
  {
    label: 'Step 04',
    title: 'Escalate or Resolve Confidently',
    detail:
      'Surface decision rationale, confidence bands, and handoff recommendations in one view.',
  },
]

export default function Landing10Page() {
  return (
    <main className="relative overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-chart-2/15 blur-3xl" />
        <div className="absolute bottom-10 left-[-8rem] h-72 w-72 rounded-full bg-chart-1/10 blur-3xl" />
        <div className="absolute right-[-6rem] top-1/3 h-80 w-80 rounded-full bg-chart-3/15 blur-3xl" />
      </div>

      <section className="relative mx-auto max-w-6xl px-6 pb-20 pt-16 sm:pt-24 lg:px-10 lg:pb-28">
        <div className="mx-auto max-w-3xl text-center">
          <p className="inline-flex rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Medical Wayfinding Platform
          </p>
          <h1 className="mt-6 text-balance text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            Clinical decisions with startup speed and clinical-grade caution.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-pretty text-base text-muted-foreground sm:text-lg">
            We combine retrieval-augmented reasoning with conformal prediction to
            guide patient interviews, narrow differential diagnosis responsibly,
            and keep uncertainty visible at every step.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/">Start Interactive Demo</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
              <Link href="/tests">View Validation Screens</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-6 pb-20 lg:px-10 lg:pb-24">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.14em] text-muted-foreground">
              Benefits
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Why teams choose this approach
            </h2>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((benefit) => (
            <article
              key={benefit.title}
              className="group rounded-2xl border border-border/70 bg-card/70 p-6 backdrop-blur transition-colors hover:border-chart-2/40"
            >
              <div className="mb-4 h-1.5 w-10 rounded-full bg-gradient-to-r from-chart-2 to-chart-1" />
              <h3 className="text-lg font-semibold tracking-tight">{benefit.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {benefit.detail}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-6 pb-20 lg:px-10 lg:pb-24">
        <div className="rounded-3xl border border-border/70 bg-card/80 p-6 shadow-sm sm:p-8 lg:p-10">
          <p className="text-sm font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Product Roadmap
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            From first symptom to confident next action
          </h2>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {roadmap.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-border bg-background/75 p-5"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-chart-2">
                  {item.label}
                </p>
                <h3 className="mt-2 text-lg font-semibold tracking-tight">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-6 pb-20 lg:px-10 lg:pb-28">
        <div className="rounded-3xl border border-chart-2/40 bg-gradient-to-br from-card to-card/60 p-8 text-center shadow-sm sm:p-10 lg:p-12">
          <p className="text-sm font-semibold uppercase tracking-[0.15em] text-muted-foreground">
            Ready to launch
          </p>
          <h2 className="mx-auto mt-3 max-w-2xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
            Bring calibrated diagnostic intelligence into every patient conversation.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Start with one workflow, measure safety and speed gains, then scale
            with confidence across your clinical organization.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/">Launch Product Tour</Link>
            </Button>
            <Button asChild size="lg" variant="secondary" className="w-full sm:w-auto">
              <Link href="/tests">See Technical Walkthrough</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  )
}
