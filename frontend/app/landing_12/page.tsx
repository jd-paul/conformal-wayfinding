import Image from "next/image"
import Link from "next/link"

import { Button } from "@/components/ui/button"

const capabilities = [
  {
    title: "Plain-language intake",
    body: "Patients describe symptoms naturally. The system extracts the clinical signal without forcing forms.",
  },
  {
    title: "Targeted follow-ups",
    body: "Each question is chosen to reduce uncertainty, not to collect every possible data point.",
  },
  {
    title: "Calibrated confidence",
    body: "Conformal retrieval keeps result sets honest, so teams see both candidates and their coverage bounds.",
  },
  {
    title: "Transparent reasoning",
    body: "Every suggestion carries a trace from observed findings to retrieval evidence and caveats.",
  },
]

const metrics = [
  { value: "96%", label: "retrieval coverage" },
  { value: "45s", label: "to first follow-up" },
  { value: "7", label: "guided questions" },
]

export default function LandingTwelvePage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="mx-auto grid w-full max-w-7xl gap-16 px-6 py-24 md:px-10 lg:grid-cols-2 lg:items-center lg:py-32">
        <div className="flex flex-col justify-center space-y-10">
          <div className="space-y-6">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
              First Opinion
            </p>
            <h1 className="max-w-xl text-balance text-5xl font-semibold tracking-tight sm:text-6xl lg:text-7xl">
              Health navigation, made clear.
            </h1>
            <p className="max-w-md text-pretty text-lg leading-relaxed text-muted-foreground">
              Turn vague symptoms into a focused, evidence-aware differential through adaptive questioning and calibrated retrieval.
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
        </div>

        <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
          <div className="overflow-hidden rounded-[2rem] border border-border bg-card p-3 shadow-xl">
            <Image
              src="/landing/analog-liquid-v3.png"
              alt="First Opinion health navigation companion"
              width={1300}
              height={820}
              priority
              className="h-auto w-full rounded-[1.5rem] border border-border/70"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 pb-32 md:px-10">
        <div className="grid gap-8 border-y border-border py-12 sm:grid-cols-3">
          {metrics.map((metric) => (
            <div key={metric.label} className="space-y-2">
              <p className="text-4xl font-semibold tracking-tight">{metric.value}</p>
              <p className="text-sm text-muted-foreground">{metric.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 pb-32 md:px-10">
        <div className="mb-16 max-w-2xl space-y-4">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Platform</p>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Built for safer first opinions
          </h2>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          {capabilities.map((capability) => (
            <article key={capability.title} className="space-y-3 rounded-2xl border border-border/80 bg-card/50 p-6">
              <h3 className="text-lg font-semibold">{capability.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{capability.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 pb-32 md:px-10">
        <div className="flex flex-col items-start justify-between gap-8 rounded-3xl border border-border bg-secondary/40 p-8 sm:p-12 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-4">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Get started</p>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Give patients a clearer first step.
            </h2>
            <p className="text-muted-foreground">
              Explore how First Opinion turns uncertainty into focused, accountable guidance.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="rounded-full px-7">
              <Link href="/">Start now</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="rounded-full px-7">
              <Link href="/test">Open sandbox</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  )
}
