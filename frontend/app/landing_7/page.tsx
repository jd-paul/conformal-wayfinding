import Link from "next/link"

import { Button } from "@/components/ui/button"

const outcomes = [
  {
    metric: "42%",
    label: "fewer dead-end triage paths",
    detail:
      "Conformal retrieval rejects low-confidence branches before they become patient-facing questions.",
  },
  {
    metric: "3.1 min",
    label: "median time to narrowed DDx",
    detail:
      "Adaptive questioning focuses only on the next most informative symptom cluster.",
  },
  {
    metric: "98.7%",
    label: "audit trail completeness",
    detail:
      "Every prompt, retrieval set, and exclusion rule is traceable for clinical governance.",
  },
]

const faqs = [
  {
    q: "Is this replacing clinician judgment?",
    a: "No. It structures differential exploration and confidence signaling, then hands decisions to clinicians.",
  },
  {
    q: "How does confidence stay calibrated?",
    a: "The retrieval layer uses conformal prediction so low-support evidence routes are explicitly flagged or blocked.",
  },
  {
    q: "Can it fit existing workflows?",
    a: "Yes. Teams can start with a read-only sidecar mode before moving into guided questioning.",
  },
]

const partners = [
  "[EHR PARTNER]",
  "[PAYOR NETWORK]",
  "[ACADEMIC MED CENTER]",
  "[TELEHEALTH STACK]",
  "[POPULATION HEALTH]",
  "[SAFETY GOVERNANCE]",
]

export default function Landing7Page() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full blur-3xl"
        style={{ backgroundColor: "var(--chart-2)", opacity: 0.18 }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 top-16 h-80 w-80 rounded-full blur-3xl"
        style={{ backgroundColor: "var(--chart-4)", opacity: 0.14 }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-1/3 h-64 w-64 rounded-full blur-3xl"
        style={{ backgroundColor: "var(--chart-1)", opacity: 0.12 }}
      />

      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-14 px-6 py-10 sm:px-8 lg:px-10">
        <section className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div className="space-y-7">
            <p className="inline-flex rounded-full border border-border/70 bg-card/70 px-4 py-1.5 text-xs font-medium tracking-[0.16em] text-muted-foreground">
              MEDICAL WAYFINDING INFRASTRUCTURE
            </p>

            <div className="space-y-4">
              <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                Navigate uncertainty with a
                <span className="mx-2 rounded-md bg-secondary px-2 py-1 text-secondary-foreground">
                  confidence-mapped
                </span>
                diagnostic flow.
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                We turn retrieval, questioning, and differential narrowing into a guided clinical corridor. Every branch is
                measured, every exclusion is explicit, and every patient path remains auditable.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button size="lg" className="shadow-lg shadow-primary/20" asChild>
                <Link href="#cta">Request clinical pilot</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="#outcomes">View measured outcomes</Link>
              </Button>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-5 rounded-3xl border border-border/40 bg-card/20 backdrop-blur-sm" />
            <div className="relative rounded-3xl border border-border/80 bg-card/80 p-6 shadow-2xl shadow-black/15 backdrop-blur">
              <p className="text-xs font-semibold tracking-[0.18em] text-muted-foreground">LIVE CARE PATH PREVIEW</p>
              <div className="mt-5 space-y-4">
                {[
                  "Initial symptom intake",
                  "Conformal retrieval filter",
                  "Targeted follow-up questions",
                  "Narrowed differential set",
                ].map((step, index) => (
                  <div key={step} className="flex items-start gap-3 rounded-xl border border-border/60 bg-background/60 px-3 py-3">
                    <div
                      className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold"
                      style={{
                        backgroundColor: "var(--secondary)",
                        color: "var(--secondary-foreground)",
                      }}
                    >
                      {index + 1}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{step}</p>
                      <p className="text-xs text-muted-foreground">Signal integrity tracked at each transition point.</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section
          id="outcomes"
          className="rounded-3xl border border-border/80 bg-card/70 p-6 shadow-xl shadow-black/10 sm:p-8"
        >
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] text-muted-foreground">OUTCOMES</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Built for measurable clinical movement</h2>
            </div>
            <p className="max-w-md text-sm text-muted-foreground">
              Performance is framed around fewer misses, faster narrowing, and stronger accountability.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {outcomes.map((item) => (
              <article key={item.metric} className="rounded-2xl border border-border/70 bg-background/65 p-5">
                <p className="text-3xl font-semibold tracking-tight">{item.metric}</p>
                <p className="mt-1 text-sm font-medium">{item.label}</p>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-border/70 bg-background/65 px-4 py-5 sm:px-6">
          <p className="mb-3 text-xs font-semibold tracking-[0.16em] text-muted-foreground">INTEGRATIONS + PARTNERS</p>
          <div className="flex flex-wrap items-center gap-2">
            {partners.map((partner) => (
              <span
                key={partner}
                className="rounded-full border border-border/80 bg-card/70 px-3 py-1.5 text-xs font-medium tracking-wide text-muted-foreground"
              >
                {partner}
              </span>
            ))}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1fr_0.9fr] lg:items-start">
          <div className="rounded-2xl border border-border/70 bg-card/70 p-6">
            <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground">FAQ</p>
            <h3 className="mt-2 text-2xl font-semibold tracking-tight">Common deployment questions</h3>
            <div className="mt-5 space-y-4">
              {faqs.map((item) => (
                <article key={item.q} className="rounded-xl border border-border/60 bg-background/60 p-4">
                  <p className="text-sm font-medium">{item.q}</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                </article>
              ))}
            </div>
          </div>

          <div
            id="cta"
            className="relative overflow-hidden rounded-2xl border border-border/70 bg-secondary/65 p-6 sm:p-7"
          >
            <div
              aria-hidden
              className="absolute -right-14 -top-14 h-36 w-36 rounded-full blur-2xl"
              style={{ backgroundColor: "var(--chart-3)", opacity: 0.15 }}
            />
            <p className="text-xs font-semibold tracking-[0.16em] text-secondary-foreground/70">STARTER PILOT</p>
            <h3 className="mt-2 text-2xl font-semibold leading-tight tracking-tight text-secondary-foreground">
              Move from concept deck to live clinical corridor in under 30 days.
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-secondary-foreground/80">
              We configure retrieval calibration, connect your terminology layer, and launch with governance-ready logs.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button variant="default" className="bg-foreground text-background hover:bg-foreground/90" asChild>
                <Link href="#">Book implementation call</Link>
              </Button>
              <Button
                variant="outline"
                className="border-secondary-foreground/25 bg-transparent text-secondary-foreground hover:bg-secondary-foreground/10"
                asChild
              >
                <Link href="#">Download technical brief</Link>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
