import { Button } from '@/components/ui/button'

const timelineSteps = [
  {
    stage: '01',
    title: 'Intake Snapshot',
    detail:
      'A guided intake captures context, symptom timing, and known risks before any diagnostic narrowing begins.',
  },
  {
    stage: '02',
    title: 'Adaptive Questioning',
    detail:
      'Each answer updates the next question set, focusing on information gain instead of generic checklists.',
  },
  {
    stage: '03',
    title: 'Confidence Calibration',
    detail:
      'Conformal retrieval gates uncertain evidence and keeps low-confidence matches from dominating outputs.',
  },
  {
    stage: '04',
    title: 'Clinician-Ready Brief',
    detail:
      'The session closes with rationale, exclusions, and handoff notes that can be reviewed in minutes.',
  },
]

const trustStatements = [
  {
    title: 'Human Oversight Built In',
    detail:
      'The system is decision support, not autonomous diagnosis. Escalation cues and review checkpoints are explicit.',
  },
  {
    title: 'Transparent Reasoning Trail',
    detail:
      'Every recommendation is paired with evidence context and confidence posture, so clinicians can audit the path.',
  },
  {
    title: 'Safety-First Defaults',
    detail:
      'When uncertainty rises, the interface prioritizes conservative guidance and prompts earlier clinical follow-up.',
  },
]

export default function Landing4Page() {
  return (
    <main className="relative overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-chart-2/20 via-transparent to-transparent" />
        <div className="absolute right-0 top-36 h-64 w-64 rounded-full bg-chart-1/10 blur-3xl" />
        <div className="absolute bottom-0 left-0 h-72 w-72 rounded-full bg-chart-3/10 blur-3xl" />
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-20 px-5 py-12 sm:px-8 sm:py-16 lg:gap-24">
        <section className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <div className="space-y-6">
            <p className="inline-flex rounded-full border border-border/80 bg-card/60 px-3 py-1 text-xs tracking-[0.2em] uppercase text-muted-foreground">
              Medical Wayfinding Platform
            </p>
            <h1 className="max-w-3xl text-4xl leading-tight font-semibold text-balance sm:text-5xl lg:text-6xl">
              Structured triage intelligence for high-stakes diagnostic decisions.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              An editorial-style command center for iterative differential diagnosis, designed to reduce ambiguity and improve confidence before clinician handoff.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button className="px-6">Start Guided Session</Button>
              <Button variant="outline" className="px-6">
                View Clinical Workflow
              </Button>
            </div>
          </div>

          <aside className="grid gap-4 rounded-2xl border border-border/70 bg-card/60 p-5 backdrop-blur sm:grid-cols-3 lg:grid-cols-1 lg:p-6">
            <div>
              <p className="text-xs tracking-[0.18em] uppercase text-muted-foreground">Session Readiness</p>
              <p className="mt-2 text-3xl font-semibold">94%</p>
            </div>
            <div>
              <p className="text-xs tracking-[0.18em] uppercase text-muted-foreground">Avg. Time to Brief</p>
              <p className="mt-2 text-3xl font-semibold">8 min</p>
            </div>
            <div>
              <p className="text-xs tracking-[0.18em] uppercase text-muted-foreground">Escalation Clarity</p>
              <p className="mt-2 text-3xl font-semibold">High</p>
            </div>
          </aside>
        </section>

        <section aria-labelledby="how-it-works" className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="how-it-works" className="text-2xl font-semibold sm:text-3xl">
              How it works
            </h2>
            <p className="max-w-xl text-sm text-muted-foreground sm:text-base">
              A four-step timeline that narrows uncertainty while preserving a reviewable clinical narrative.
            </p>
          </div>

          <ol className="grid gap-4 md:grid-cols-2">
            {timelineSteps.map((step) => (
              <li key={step.stage} className="rounded-2xl border border-border/70 bg-card/50 p-5 transition-colors hover:bg-card/80 sm:p-6">
                <p className="text-sm tracking-[0.2em] uppercase text-chart-2">{step.stage}</p>
                <h3 className="mt-3 text-xl font-medium">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">{step.detail}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="trust-and-safety" className="rounded-3xl border border-border/70 bg-card/50 p-6 sm:p-8 lg:p-10">
          <div className="max-w-2xl">
            <h2 id="trust-and-safety" className="text-2xl font-semibold sm:text-3xl">
              Trust and safety statements
            </h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">
              Built for medical contexts where explainability, supervision, and conservative behavior are non-negotiable.
            </p>
          </div>

          <div className="mt-8 grid gap-4 lg:grid-cols-3">
            {trustStatements.map((item) => (
              <article key={item.title} className="rounded-2xl border border-border/70 bg-background/40 p-5">
                <h3 className="text-base font-semibold sm:text-lg">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-border/70 bg-secondary/50 p-6 sm:p-8 lg:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs tracking-[0.2em] uppercase text-muted-foreground">Call to action</p>
              <h2 className="text-2xl font-semibold sm:text-3xl">
                Deploy a safer diagnostic intake flow without adding friction to care teams.
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Launch a pilot and validate how confidence-calibrated retrieval can improve triage quality in your environment.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button className="px-6">Book Pilot Review</Button>
              <Button variant="outline" className="px-6">
                Download One-Pager
              </Button>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
