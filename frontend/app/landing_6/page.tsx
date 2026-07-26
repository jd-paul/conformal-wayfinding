import Link from "next/link"

import { Button } from "@/components/ui/button"

const comparisonRows = [
  {
    area: "Questioning strategy",
    baseline: "Fixed intake form, same path for every patient",
    wayfinding: "Adaptive follow-ups selected from evolving differential",
  },
  {
    area: "Safety handling",
    baseline: "Critical red flags may be buried in long notes",
    wayfinding: "Red flags are elevated immediately with explicit urgency",
  },
  {
    area: "Diagnostic confidence",
    baseline: "Single answer without confidence boundaries",
    wayfinding: "Conformal retrieval keeps only calibrated evidence sets",
  },
  {
    area: "Clinician handoff",
    baseline: "Narrative summary with variable structure",
    wayfinding: "Structured rationale, exclusions, and next-best questions",
  },
]

const processSteps = [
  {
    title: "Collect",
    detail:
      "Capture presenting concern, key symptoms, and safety context in plain language.",
  },
  {
    title: "Narrow",
    detail:
      "Retrieve evidence-backed candidates, then prune using conformal thresholds.",
  },
  {
    title: "Interrogate",
    detail:
      "Ask high-yield follow-up questions that maximize diagnostic separation.",
  },
  {
    title: "Escalate",
    detail:
      "Surface urgency, recommended next actions, and clinician-ready rationale.",
  },
]

export default function Landing6Page() {
  return (
    <main className="bg-background text-foreground">
      <section className="relative overflow-hidden border-b border-border/70">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,var(--color-primary),transparent_40%)] opacity-15" />
        <div className="pointer-events-none absolute -right-28 top-28 h-72 w-72 rounded-full bg-chart-2/15 blur-3xl" />
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-14 md:grid-cols-[1.2fr_0.8fr] md:py-20 lg:gap-12">
          <div className="relative z-10 space-y-7">
            <p className="inline-flex rounded-full border border-border bg-card/60 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Medical Wayfinding
            </p>
            <h1 className="max-w-xl text-balance text-4xl font-semibold leading-tight md:text-5xl lg:text-6xl">
              Structured diagnostic support that thinks in steps, not guesses.
            </h1>
            <p className="max-w-lg text-pretty text-base leading-relaxed text-muted-foreground md:text-lg">
              Move from broad symptom intake to focused differential diagnosis with an
              adaptive questioning loop designed for clinical clarity.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="min-w-44">
                <Link href="/">Launch Assistant</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="min-w-44">
                <Link href="#comparison">See the Model</Link>
              </Button>
            </div>
          </div>

          <aside className="relative z-10 self-end rounded-2xl border border-border bg-card/70 p-6 shadow-sm backdrop-blur md:-mb-8 lg:p-7">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Why this layout works
            </p>
            <ul className="mt-4 space-y-4 text-sm leading-relaxed text-card-foreground">
              <li className="border-l-2 border-primary pl-3">
                Evidence filtering keeps low-confidence retrievals from driving questions.
              </li>
              <li className="border-l-2 border-chart-2 pl-3">
                Asymmetric UI separates narrative context from key operational facts.
              </li>
              <li className="border-l-2 border-chart-4 pl-3">
                Every iteration documents why conditions were kept, merged, or excluded.
              </li>
            </ul>
          </aside>
        </div>
      </section>

      <section id="comparison" className="mx-auto max-w-6xl px-6 py-14 md:py-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl font-semibold md:text-3xl">Comparison at a glance</h2>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            A table-like view of how iterative wayfinding differs from static triage flows.
          </p>
        </div>

        <div
          className="overflow-hidden rounded-2xl border border-border"
          role="table"
          aria-label="Comparison between static triage and medical wayfinding"
        >
          <div className="hidden grid-cols-[1.1fr_1fr_1fr] bg-muted/60 text-sm font-medium md:grid" role="rowgroup">
            <div className="border-r border-border px-5 py-4" role="columnheader">
              Capability
            </div>
            <div className="border-r border-border px-5 py-4" role="columnheader">
              Typical intake tooling
            </div>
            <div className="px-5 py-4" role="columnheader">
              Medical wayfinding system
            </div>
          </div>

          <div role="rowgroup">
            {comparisonRows.map((row, index) => (
              <div
                key={row.area}
                className="grid border-t border-border first:border-t-0 md:grid-cols-[1.1fr_1fr_1fr]"
                role="row"
              >
                <div className="border-border bg-card/50 px-5 py-4 font-medium md:border-r" role="cell">
                  {row.area}
                </div>
                <div className="border-border px-5 py-4 text-sm leading-relaxed text-muted-foreground md:border-r" role="cell">
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground/80 md:hidden">
                    Typical intake tooling
                  </span>
                  {row.baseline}
                </div>
                <div className="px-5 py-4 text-sm leading-relaxed" role="cell">
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground/80 md:hidden">
                    Medical wayfinding system
                  </span>
                  <span className={index % 2 === 0 ? "text-foreground" : "text-foreground/90"}>{row.wayfinding}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-border/70 bg-muted/30">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-[0.9fr_1.1fr] md:py-16">
          <div className="space-y-3">
            <h2 className="text-2xl font-semibold md:text-3xl">Process in four passes</h2>
            <p className="text-sm leading-relaxed text-muted-foreground md:text-base">
              Each pass constrains uncertainty and leaves a clear audit trail for clinical
              review.
            </p>
          </div>

          <ol className="space-y-4">
            {processSteps.map((step, index) => (
              <li key={step.title} className="grid grid-cols-[auto_1fr] gap-4 rounded-xl border border-border bg-card/70 p-4">
                <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                  {index + 1}
                </span>
                <div>
                  <p className="font-semibold">{step.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-14 md:py-20">
        <div className="grid gap-6 rounded-2xl border border-border bg-card p-7 md:grid-cols-[1.3fr_0.7fr] md:items-center md:p-9">
          <div>
            <h2 className="text-2xl font-semibold md:text-3xl">Build safer diagnostic momentum</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground md:text-base">
              Start a session and watch the assistant shift from broad exploration to
              confidence-aware recommendations.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row md:flex-col md:justify-self-end">
            <Button asChild size="lg" className="w-full md:w-44">
              <Link href="/">Start now</Link>
            </Button>
            <Button asChild size="lg" variant="secondary" className="w-full md:w-44">
              <Link href="/test">View test route</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  )
}
