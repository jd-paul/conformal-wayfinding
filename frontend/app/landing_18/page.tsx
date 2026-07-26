import Image from "next/image"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { ArrowRight, Check, X } from "lucide-react"

const beforeItems = [
  {
    title: "Search-result roulette",
    body: "Patients scroll through generic lists and end up more anxious than informed.",
  },
  {
    title: "Static questionnaires",
    body: "One-size-fits-all forms ask the wrong questions and miss the details that matter.",
  },
  {
    title: "Opaque confidence",
    body: "There is no clear sense of how likely a suggestion is or what to do next.",
  },
]

const afterItems = [
  {
    title: "Plain-language case builder",
    body: "Describe symptoms in your own words; the system structures a focused clinical profile.",
  },
  {
    title: "Adaptive follow-up questions",
    body: "Each next question targets the biggest remaining uncertainty instead of tiring checkboxes.",
  },
  {
    title: "Calibrated differential guidance",
    body: "Conformal-prediction retrieval keeps confidence explicit and next steps transparent.",
  },
]

const checklistCards = [
  {
    label: "Symptoms in plain language",
    detail: "No medical jargon required to start.",
  },
  {
    label: "Targeted questioning",
    detail: "Follow-ups adapt as the case evolves.",
  },
  {
    label: "Confidence you can see",
    detail: "Uncertainty is shown, not hidden.",
  },
]

const trustSignals = [
  { metric: "3×", label: "faster narrowing", detail: "Of the differential in prototype evaluations." },
  { metric: "100%", label: "traceable reasoning", detail: "Every suggestion links back to observed findings." },
  { metric: "24/7", label: "first-opinion triage", detail: "Available before clinical escalation." },
]

export default function LandingEighteenPage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-20 top-0 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute right-0 top-32 h-[24rem] w-[24rem] rounded-full bg-secondary/30 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-muted/30 blur-3xl" />
      </div>

      <section className="mx-auto w-full max-w-7xl px-6 pt-16 md:px-10 lg:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center rounded-full border border-border bg-card px-4 py-1 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Medical Wayfinding Platform
          </div>
          <h1 className="mt-6 text-balance text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            Less guessing. More direction.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            First Opinion turns vague symptoms into a focused, evidence-aware differential diagnosis through adaptive questioning and calibrated retrieval.
          </p>
        </div>

        <div className="relative mt-14 grid gap-6 lg:grid-cols-2 lg:gap-0">
          <div className="rounded-3xl border border-border bg-muted/30 p-6 sm:p-8 lg:rounded-r-none">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <X className="size-4 text-destructive" />
              Before
            </div>
            <h2 className="text-2xl font-semibold tracking-tight">The old first step</h2>
            <ul className="mt-6 space-y-5">
              {beforeItems.map((item) => (
                <li key={item.title} className="flex gap-4">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-destructive/10">
                    <X className="size-3.5 text-destructive" />
                  </span>
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <p className="text-sm leading-relaxed text-muted-foreground">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative rounded-3xl border border-primary/20 bg-card p-6 shadow-xl sm:p-8 lg:rounded-l-none lg:bg-gradient-to-br lg:from-card lg:to-secondary/30">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary-foreground">
              <Check className="size-4 text-primary" />
              With First Opinion
            </div>
            <h2 className="text-2xl font-semibold tracking-tight">A guided path forward</h2>

            <div className="relative mt-6 overflow-hidden rounded-2xl border border-border bg-background p-2">
              <Image
                src="/landing/analog-liquid-v4.png"
                alt="First Opinion health navigation companion"
                width={1300}
                height={820}
                priority
                className="h-auto w-full rounded-xl border border-border/70"
              />
              <div className="absolute bottom-4 left-4 rounded-xl border border-border bg-card/95 px-4 py-2 shadow-lg">
                <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Calibrated confidence</p>
                <p className="text-lg font-semibold">0.83 certain</p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {checklistCards.map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-border bg-background/70 p-4"
                >
                  <div className="mb-2 flex items-center gap-2">
                    <Check className="size-4 text-primary" />
                    <p className="text-sm font-medium">{card.label}</p>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">{card.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground lg:block">
            vs
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="rounded-full px-7 text-sm">
            <Link href="/">
              Launch assistant
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="rounded-full px-7 text-sm">
            <Link href="/tests">View prototype tests</Link>
          </Button>
        </div>
      </section>

      <section className="mx-auto mt-20 w-full max-w-7xl px-6 md:px-10">
        <div className="mb-8 flex flex-col gap-2">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">What changes</p>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">From uncertainty to actionable next questions</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {afterItems.map((item, index) => (
            <article
              key={item.title}
              className="flex gap-5 rounded-2xl border border-border bg-card/70 p-6"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">
                {index + 1}
              </span>
              <div>
                <h3 className="mb-1 text-lg font-semibold">{item.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-20 w-full max-w-7xl px-6 md:px-10">
        <div className="rounded-3xl border border-border bg-card/70 p-8 sm:p-10">
          <div className="mb-8 flex flex-col gap-2">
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

      <section className="mx-auto w-full max-w-7xl px-6 pb-24 pt-20 md:px-10">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-r from-card to-secondary/50 p-8 sm:p-10 md:p-12">
          <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-primary/20 blur-2xl" />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Ready to explore</p>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Give patients a safer first step toward diagnosis</h2>
              <p className="text-muted-foreground">
                Replace open-ended worry with structured, confidence-aware guidance that knows when to escalate.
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
