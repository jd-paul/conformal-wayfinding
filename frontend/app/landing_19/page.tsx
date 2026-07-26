import Image from "next/image"
import Link from "next/link"

import { Button } from "@/components/ui/button"

const trustRows = [
  {
    title: "HIPAA-ready architecture",
    description:
      "Data flows are designed around encryption at rest and in transit, with audit logging built into every retrieval and recommendation.",
  },
  {
    title: "Calibrated confidence bounds",
    description:
      "Conformal prediction keeps candidate sets honest, so teams see coverage guarantees alongside every narrowing step.",
  },
  {
    title: "Human-in-the-loop escalation",
    description:
      "Red-flag patterns and low-confidence regions route automatically to clinical review before any guidance is finalized.",
  },
  {
    title: "Transparent reasoning",
    description:
      "Each differential links back to observed findings, exclusion logic, and source evidence for defensible review.",
  },
]

const securityPillars = [
  {
    label: "End-to-end encryption",
    detail: "TLS 1.3 in transit, AES-256 at rest",
  },
  {
    label: "Role-based access",
    detail: "Least-privilege controls for clinical staff",
  },
  {
    label: "Immutable audit trail",
    detail: "Every query, retrieval, and edit is logged",
  },
  {
    label: "Adversarial testing",
    detail: "Continuous safety and edge-case evaluation",
  },
]

const partnerLogos = [
  "Academic Medical Center",
  "Regional Health System",
  "Digital Health Network",
  "Clinical Research Consortium",
  "Payer Innovation Lab",
]

export default function LandingNineteenPage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-0 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute bottom-0 left-0 h-80 w-80 rounded-full bg-chart-2/10 blur-3xl" />
        <div className="absolute right-0 top-1/3 h-72 w-72 rounded-full bg-chart-3/10 blur-3xl" />
      </div>

      <section className="mx-auto w-full max-w-6xl px-6 pt-16 text-center md:px-10 md:pt-24">
        <div className="inline-flex items-center rounded-full border border-border bg-card px-4 py-1 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Enterprise Trust
        </div>

        <h1 className="mx-auto mt-6 max-w-3xl text-balance text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
          Health navigation your security team can trust.
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
          First Opinion brings adaptive symptom interviews, conformal retrieval,
          and transparent reasoning into environments where safety and compliance
          are non-negotiable.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="rounded-full px-7 text-sm">
            <Link href="/">Request a security review</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="rounded-full px-7 text-sm">
            <Link href="/tests">View trust documentation</Link>
          </Button>
        </div>
      </section>

      <section className="mx-auto mt-14 w-full max-w-6xl px-6 md:px-10">
        <div className="relative mx-auto max-w-5xl">
          <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-b from-primary/20 via-transparent to-chart-2/20 blur-2xl" />
          <div className="relative overflow-hidden rounded-2xl border border-border bg-card/90 shadow-2xl">
            <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-4 py-3">
              <div className="h-3 w-3 rounded-full bg-destructive/70" />
              <div className="h-3 w-3 rounded-full bg-chart-3/70" />
              <div className="h-3 w-3 rounded-full bg-chart-2/70" />
              <div className="ml-4 flex-1 rounded-md border border-border bg-background/70 px-3 py-1 text-xs text-muted-foreground">
                first-opinion.health / enterprise
              </div>
            </div>
            <div className="bg-gradient-to-br from-background to-muted/30 p-3 sm:p-5">
              <Image
                src="/landing/analog-liquid-v5.png"
                alt="First Opinion health navigation companion"
                width={1300}
                height={820}
                priority
                className="h-auto w-full rounded-xl border border-border/70"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 py-20 md:px-10">
        <div className="mb-10 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Security &amp; safety
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Built for regulated, high-stakes environments
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {securityPillars.map((pillar) => (
            <article
              key={pillar.label}
              className="rounded-2xl border border-border/80 bg-card/70 p-5 text-center"
            >
              <h3 className="text-base font-semibold">{pillar.label}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {pillar.detail}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 pb-20 md:px-10">
        <div className="rounded-3xl border border-border bg-card/70 p-8 sm:p-10 lg:p-12">
          <div className="mb-10 text-center">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
              Why teams trust us
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Safety is not a feature. It is the foundation.
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {trustRows.map((row) => (
              <article
                key={row.title}
                className="flex gap-4 rounded-2xl border border-border/80 bg-background/70 p-5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5 text-secondary-foreground"
                  >
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-base font-semibold">{row.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {row.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 pb-20 md:px-10">
        <div className="mb-8 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Trusted by forward-thinking clinical organizations
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {partnerLogos.map((logo) => (
            <div
              key={logo}
              className="flex h-20 items-center justify-center rounded-2xl border border-border/80 bg-card/60 px-4 text-center"
            >
              <span className="text-sm font-medium text-muted-foreground">
                {logo}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 pb-24 md:px-10">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-r from-card to-secondary/50 p-8 text-center sm:p-10 lg:p-12">
          <div className="pointer-events-none absolute left-1/2 top-0 h-40 w-40 -translate-x-1/2 rounded-full bg-primary/20 blur-2xl" />
          <div className="relative">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
              Ready to evaluate
            </p>
            <h2 className="mx-auto mt-3 max-w-2xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
              Bring First Opinion into your compliance review.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-sm text-muted-foreground sm:text-base">
              Get architecture diagrams, security questionnaires, and a sandbox
              for clinical validation.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="rounded-full px-7">
                <Link href="/">Start security review</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="rounded-full px-7">
                <Link href="/test">Open sandbox</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
