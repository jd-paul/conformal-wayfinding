import Image from "next/image"
import Link from "next/link"

import { Button } from "@/components/ui/button"

const valueProps = [
  {
    title: "Plain-language intake",
    description:
      "Patients describe what they feel in everyday words. The system translates free-form symptoms into a structured clinical profile.",
  },
  {
    title: "Targeted follow-ups",
    description:
      "Adaptive questioning focuses on the most useful next signal, skipping the exhaustive checklists that slow real care down.",
  },
  {
    title: "Calibrated confidence",
    description:
      "Conformal prediction keeps uncertainty visible, so every recommendation comes with honest, retrieval-backed certainty bounds.",
  },
]

const features = [
  {
    title: "Retrieval with confidence bounds",
    body: "Result sets are calibrated so clinicians reason about risk ranges, not just ranked guesses.",
  },
  {
    title: "Transparent reasoning",
    body: "Every output links back to observed findings, retrieval evidence, and clear safety caveats.",
  },
  {
    title: "Safety-first design",
    body: "Risky symptom patterns surface caution language early and route toward urgent care when needed.",
  },
  {
    title: "Built for iteration",
    body: "Evidence reviews, retrieval updates, and real-world evaluations continuously tighten performance.",
  },
]

const trustSignals = [
  {
    metric: "96%",
    label: "confidence-calibrated retrieval coverage",
  },
  {
    metric: "45s",
    label: "to first targeted follow-up question",
  },
  {
    metric: "7",
    label: "average guided questions per case",
  },
]

export default function LandingElevenPage() {
  return (
    <main className="relative w-full overflow-x-hidden bg-background text-foreground">
      {/* Cinematic full-bleed hero */}
      <section className="relative flex min-h-screen flex-col justify-between px-6 py-10 md:px-10 lg:px-16">
        {/* Background image */}
        <div className="absolute inset-0 -z-20">
          <Image
            src="/landing/analog-liquid-v2.png"
            alt="First Opinion health navigation companion"
            width={1300}
            height={820}
            priority
            className="h-full w-full object-cover"
          />
        </div>

        {/* Gradient overlay for legibility */}
        <div
          className="absolute inset-0 -z-10 bg-gradient-to-b from-background/90 via-background/45 to-background/90"
          aria-hidden="true"
        />

        {/* Top: brand marker */}
        <div className="relative z-10">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/80">
            First Opinion
          </p>
        </div>

        {/* Center: oversized white headline */}
        <div className="relative z-10 flex flex-1 flex-col justify-center py-16">
          <h1 className="max-w-5xl text-balance text-6xl font-semibold tracking-tighter text-white sm:text-7xl md:text-8xl lg:text-9xl">
            Navigate uncertainty.
          </h1>
          <p className="mt-6 max-w-2xl text-balance text-lg leading-relaxed text-white/80 sm:text-xl md:text-2xl">
            A health navigation companion that turns symptoms into a focused,
            evidence-aware differential diagnosis.
          </p>
        </div>

        {/* Bottom CTAs */}
        <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button
            asChild
            size="lg"
            className="rounded-full bg-white px-8 text-sm font-medium text-background hover:bg-white/90"
          >
            <Link href="/">Start your assessment</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="rounded-full border-white/30 bg-white/10 px-8 text-sm font-medium text-white backdrop-blur-sm hover:bg-white/20 hover:text-white"
          >
            <Link href="/tests">View prototype tests</Link>
          </Button>
        </div>
      </section>

      {/* Value props */}
      <section className="mx-auto w-full max-w-7xl px-6 py-24 md:px-10 lg:py-32">
        <div className="mb-12 flex flex-col gap-4 md:mb-16">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
            How it works
          </p>
          <h2 className="max-w-3xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
            From first symptom to focused direction
          </h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {valueProps.map((prop, index) => (
            <article
              key={prop.title}
              className="relative rounded-2xl border border-border bg-card/60 p-6 backdrop-blur-sm"
            >
              <p className="mb-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">
                {index + 1}
              </p>
              <h3 className="mb-3 text-xl font-semibold">{prop.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {prop.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Feature grid */}
      <section className="mx-auto w-full max-w-7xl px-6 py-24 md:px-10 lg:py-32">
        <div className="mb-12 flex flex-col gap-4 md:mb-16">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Platform capabilities
          </p>
          <h2 className="max-w-3xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
            Rigorous medical decision support
          </h2>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          {features.map((feature) => (
            <article
              key={feature.title}
              className="rounded-2xl border-l-2 border-primary bg-card/50 p-6 pl-7"
            >
              <h3 className="mb-2 text-lg font-semibold">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {feature.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Trust + final CTA */}
      <section className="mx-auto w-full max-w-7xl px-6 pb-24 md:px-10 lg:pb-32">
        <div className="rounded-3xl border border-border bg-card/60 p-8 sm:p-10 lg:p-14">
          <div className="mb-10 grid gap-8 sm:grid-cols-3">
            {trustSignals.map((signal) => (
              <div key={signal.label}>
                <p className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
                  {signal.metric}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {signal.label}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-6 rounded-2xl bg-secondary/40 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="max-w-2xl space-y-2">
              <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Give patients a safer first step
              </h3>
              <p className="text-muted-foreground">
                Turn symptoms into actionable next questions with an interface
                built for modern health navigation.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="rounded-full px-7">
                <Link href="/">Launch assistant</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="rounded-full px-7"
              >
                <Link href="/tests">Open sandbox</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
