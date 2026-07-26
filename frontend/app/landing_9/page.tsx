const matrix = [
  {
    capability: "Adaptive intake",
    baseline: "Fixed questionnaire",
    guided: "Question flow reshapes per answer",
    safety: "Red-flag branches open immediately",
  },
  {
    capability: "Evidence tracking",
    baseline: "Notes scattered by visit",
    guided: "Symptoms mapped to differential shifts",
    safety: "Visible rationale behind every narrowing step",
  },
  {
    capability: "Risk visibility",
    baseline: "Escalation often delayed",
    guided: "Confidence updated at each turn",
    safety: "Low-confidence paths trigger clinician review",
  },
  {
    capability: "Operational handoff",
    baseline: "Manual context transfer",
    guided: "Structured summary ready for handoff",
    safety: "Missing critical details are flagged",
  },
]

const safeguards = [
  {
    title: "Early risk surfacing",
    detail:
      "Potentially dangerous patterns are highlighted before the interview completes, so teams can escalate without waiting for a full pass.",
  },
  {
    title: "Transparent confidence boundaries",
    detail:
      "Each recommendation includes confidence-aware boundaries, reducing overreach when the available evidence is thin or conflicting.",
  },
  {
    title: "Structured clinical handoff",
    detail:
      "The final output packages findings, exclusions, and rationale in a handoff-ready format to reduce interpretation drift.",
  },
]

export default function Landing9Page() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="relative overflow-hidden border-b border-border">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-20 top-16 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute right-0 top-0 h-96 w-96 rounded-full bg-secondary blur-3xl" />
        </div>

        <section className="relative mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-20 md:px-10 md:py-28">
          <p className="w-fit rounded-full border border-border bg-card px-4 py-1 text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
            Medical wayfinding
          </p>

          <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div className="space-y-6">
              <h1 className="text-4xl leading-tight font-semibold text-balance md:text-6xl">
                Reduce diagnostic uncertainty with a guided, evidence-first intake path.
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
                Our multi-step assistant narrows differential diagnoses through targeted questioning,
                explicit rationale, and confidence-aware retrieval so teams can act earlier with less
                guesswork.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <a
                  href="#primary-cta"
                  className="inline-flex items-center justify-center rounded-lg bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90"
                >
                  Start clinical pilot
                </a>
                <a
                  href="#feature-matrix"
                  className="inline-flex items-center justify-center rounded-lg border border-border bg-card px-5 py-3 text-sm font-medium transition hover:bg-accent"
                >
                  Review capability matrix
                </a>
              </div>
            </div>

            <div className="grid gap-3 rounded-2xl border border-border bg-card/60 p-5 backdrop-blur">
              <p className="text-sm text-muted-foreground">Built for high-stakes triage contexts</p>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-lg bg-background p-3">
                  <p className="text-xl font-semibold">1</p>
                  <p className="text-xs text-muted-foreground">Question at a time</p>
                </div>
                <div className="rounded-lg bg-background p-3">
                  <p className="text-xl font-semibold">3x</p>
                  <p className="text-xs text-muted-foreground">Clearer rationale trace</p>
                </div>
                <div className="rounded-lg bg-background p-3">
                  <p className="text-xl font-semibold">0</p>
                  <p className="text-xs text-muted-foreground">Black-box steps</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section id="feature-matrix" className="mx-auto w-full max-w-6xl px-6 py-16 md:px-10 md:py-24">
        <div className="mb-8 space-y-3">
          <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">Feature matrix</p>
          <h2 className="text-3xl font-semibold md:text-4xl">Compare baseline intake to guided wayfinding</h2>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border">
          <div className="grid grid-cols-1 border-b border-border bg-muted/40 p-4 text-sm font-medium md:grid-cols-4 md:p-5">
            <p>Capability</p>
            <p className="text-muted-foreground">Conventional flow</p>
            <p className="text-muted-foreground">Wayfinding flow</p>
            <p className="text-muted-foreground">Risk-control impact</p>
          </div>
          {matrix.map((row) => (
            <div
              key={row.capability}
              className="grid grid-cols-1 gap-2 border-b border-border/70 bg-card p-4 text-sm last:border-b-0 md:grid-cols-4 md:gap-4 md:p-5"
            >
              <p className="font-medium">{row.capability}</p>
              <p className="text-muted-foreground">{row.baseline}</p>
              <p>{row.guided}</p>
              <p>{row.safety}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-card/30">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 py-16 md:px-10 md:py-24 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="space-y-4">
            <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">Risk reduction</p>
            <h2 className="text-3xl font-semibold md:text-4xl">A narrative designed to lower avoidable diagnostic drift</h2>
            <p className="text-muted-foreground">
              The system is tuned to ask what matters next, keep uncertainty visible, and route fragile
              cases toward human oversight before confidence is overstated.
            </p>
          </div>
          <div className="grid gap-4">
            {safeguards.map((item, index) => (
              <article key={item.title} className="rounded-xl border border-border bg-background p-5">
                <p className="mb-2 text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
                  Step {index + 1}
                </p>
                <h3 className="mb-2 text-lg font-semibold">{item.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="primary-cta" className="mx-auto w-full max-w-6xl px-6 py-16 md:px-10 md:py-24">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-r from-card to-background p-8 md:p-12">
          <div className="pointer-events-none absolute inset-y-0 right-0 w-1/3 bg-primary/10 blur-2xl" />
          <div className="relative grid gap-6 md:grid-cols-[1.2fr_auto] md:items-center">
            <div className="space-y-3">
              <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">Primary CTA</p>
              <h2 className="text-2xl font-semibold md:text-3xl">
                Launch a controlled pilot with measurable safety checkpoints.
              </h2>
              <p className="text-sm text-muted-foreground md:text-base">
                Validate performance on your workflow, review rationale quality, and calibrate escalation
                thresholds with clinical stakeholders.
              </p>
            </div>
            <a
              href="#"
              className="inline-flex h-fit items-center justify-center rounded-lg bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              Request pilot planning
            </a>
          </div>
        </div>
      </section>
    </main>
  )
}
