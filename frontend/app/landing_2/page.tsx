import Link from "next/link"

import { Button } from "@/components/ui/button"

const proofPoints = [
  { label: "Avg. triage time", value: "-42%", note: "from intake to first recommendation" },
  { label: "Guideline coverage", value: "98.6%", note: "mapped to validated care pathways" },
  { label: "Clinician confidence", value: "4.8/5", note: "across pilot hospitals" },
]

const featureBlocks = [
  {
    title: "Adaptive Intake",
    description:
      "Context-aware questioning adjusts in real time to symptoms, risk factors, and care setting.",
  },
  {
    title: "Explainable Reasoning",
    description:
      "Every recommendation includes source evidence, exclusion logic, and confidence intervals.",
  },
  {
    title: "Operational Safety",
    description:
      "Built-in escalation rules flag red-flag presentations for immediate human review.",
  },
]

const navItems = ["Product", "Clinical", "Pricing", "Resources"]

export default function LandingTwoPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-16 top-10 h-64 w-64 rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute right-0 top-36 h-72 w-72 rounded-full bg-chart-2/20 blur-3xl" />
        <div className="absolute left-1/3 top-[28rem] h-80 w-80 rounded-full bg-chart-4/15 blur-3xl" />
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col px-4 pb-10 pt-6 sm:px-6 lg:px-10">
        <header className="sticky top-4 z-30 mb-8">
          <div className="rounded-2xl border border-border bg-background/85 px-4 py-3 shadow-lg backdrop-blur-sm sm:px-6">
            <nav className="flex items-center justify-between gap-4">
              <a href="#" className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-chart-2" />
                <span className="text-sm font-semibold tracking-[0.14em]">WAYFIND AI</span>
              </a>
              <ul className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
                {navItems.map((item) => (
                  <li key={item}>
                    <a className="transition-colors hover:text-foreground" href="#">
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
              <Button asChild size="sm" className="rounded-lg">
                <a href="#demo">Book Demo</a>
              </Button>
            </nav>
          </div>
        </header>

        <section className="relative isolate overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-card via-background to-secondary/35 px-6 py-10 sm:px-10 sm:py-14 lg:px-14">
          <div className="pointer-events-none absolute -left-24 top-1/3 h-52 w-52 rounded-full bg-chart-2/20 blur-3xl" />
          <div className="pointer-events-none absolute -right-24 top-0 h-56 w-56 rounded-full bg-chart-1/15 blur-3xl" />

          <div className="grid items-start gap-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <p className="mb-5 inline-flex items-center rounded-full border border-border bg-background/60 px-3 py-1 text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
                Clinical Intelligence for Startup-Speed Teams
              </p>
              <h1 className="max-w-2xl text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
                AI wayfinding that helps care teams decide faster, with clearer evidence.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
                Launch patient-facing triage and clinician-support workflows without sacrificing transparency,
                governance, or safety controls.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild id="demo" size="lg" className="rounded-xl">
                  <a href="#">Start Clinical Pilot</a>
                </Button>
                <Button asChild size="lg" variant="outline" className="rounded-xl">
                  <a href="#">See Product Walkthrough</a>
                </Button>
              </div>
            </div>

            <aside className="grid gap-3 rounded-2xl border border-border bg-card/80 p-4 sm:p-5 backdrop-blur">
              <div className="rounded-xl border border-border bg-background/70 p-4">
                <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Live Session</p>
                <p className="mt-2 text-sm">Respiratory complaint triage in progress</p>
                <div className="mt-4 h-2 rounded-full bg-muted">
                  <div className="h-2 w-3/4 rounded-full bg-chart-2" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-background/70 p-4">
                  <p className="text-xs text-muted-foreground">Risk Level</p>
                  <p className="mt-2 text-lg font-semibold">Moderate</p>
                </div>
                <div className="rounded-xl border border-border bg-background/70 p-4">
                  <p className="text-xs text-muted-foreground">Evidence Hits</p>
                  <p className="mt-2 text-lg font-semibold">17</p>
                </div>
              </div>
              <div className="rounded-xl border border-border bg-background/70 p-4 text-sm text-muted-foreground">
                Differential narrowed from 6 to 2 likely causes with exclusion rationale included.
              </div>
            </aside>
          </div>
        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          {proofPoints.map((point) => (
            <article key={point.label} className="rounded-2xl border border-border bg-card/80 p-5 backdrop-blur">
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{point.label}</p>
              <p className="mt-3 text-3xl font-semibold">{point.value}</p>
              <p className="mt-2 text-sm text-muted-foreground">{point.note}</p>
            </article>
          ))}
        </section>

        <section className="mt-10 rounded-3xl border border-border bg-card/70 p-6 sm:p-8 lg:p-10">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-2xl font-semibold sm:text-3xl">Built for credible clinical deployment</h2>
            <p className="max-w-md text-sm leading-6 text-muted-foreground">
              A focused stack for startup teams that need enterprise-grade trust from day one.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {featureBlocks.map((feature) => (
              <article key={feature.title} className="rounded-2xl border border-border bg-background/70 p-5">
                <h3 className="text-lg font-semibold">{feature.title}</h3>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{feature.description}</p>
              </article>
            ))}
          </div>
        </section>

        <footer className="mt-10 rounded-3xl border border-border bg-card px-6 py-8 sm:px-8 sm:py-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-2xl font-semibold sm:text-3xl">Bring dependable AI into your care pathway.</h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
                Join design partners shaping safe, explainable diagnostics from intake to escalation.
              </p>
            </div>
            <div className="flex w-full max-w-md flex-col gap-3 sm:flex-row">
              <input
                type="email"
                placeholder="Work email"
                className="h-11 flex-1 rounded-xl border border-input bg-background px-4 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40"
              />
              <Button type="button" className="h-11 rounded-xl px-5 text-sm font-semibold">
                Request Access
              </Button>
            </div>
          </div>
        </footer>

        <div className="mt-6">
          <Link href="/landing_1" className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
            View another variant
          </Link>
        </div>
      </div>
    </main>
  )
}
