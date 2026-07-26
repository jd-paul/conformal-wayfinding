"use client";

import Link from "next/link";

const metrics = [
  { value: "92%", label: "first-pass diagnostic narrowing" },
  { value: "3.4x", label: "faster interview completion" },
  { value: "18k+", label: "clinical pathways indexed" },
  { value: "0.84", label: "median conformal confidence" },
];

const features = [
  {
    title: "Adaptive Question Engine",
    detail:
      "Turns each answer into the next highest-value question, reducing interview fatigue while preserving clinical signal.",
  },
  {
    title: "Conformal Retrieval Layer",
    detail:
      "Applies calibrated confidence thresholds to retrieved evidence so uncertain paths are flagged before they mislead.",
  },
  {
    title: "Differential Drift Tracking",
    detail:
      "Shows how diagnoses move up or down as new symptoms arrive, giving teams a transparent reasoning trail.",
  },
  {
    title: "Clinician-Ready Handoff",
    detail:
      "Exports a concise report with key exclusions, confidence context, and next-step recommendations in one view.",
  },
];

export default function LandingThreePage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0">
        <div className="aurora-one absolute -left-20 top-8 h-56 w-56 rounded-full bg-primary/15 blur-3xl" />
        <div className="aurora-two absolute right-0 top-40 h-72 w-72 rounded-full bg-muted blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,color-mix(in_oklch,var(--primary),transparent_88%),transparent_45%),radial-gradient(circle_at_80%_30%,color-mix(in_oklch,var(--muted),transparent_75%),transparent_40%)]" />
      </div>

      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10 md:gap-12 md:px-8 md:py-14">
        <section className="rise rounded-3xl border border-border bg-card/80 p-5 shadow-[0_24px_90px_-40px_var(--foreground)] backdrop-blur sm:p-8 md:p-10">
          <p className="mb-4 inline-flex rounded-full border border-border bg-background/70 px-3 py-1 text-xs tracking-[0.2em] text-muted-foreground uppercase">
            Medical Wayfinding Platform
          </p>
          <div className="grid gap-8 md:grid-cols-[1.1fr_0.9fr] md:items-end">
            <div>
              <h1 className="max-w-xl text-3xl leading-tight font-semibold text-balance sm:text-4xl md:text-5xl">
                Build a sharper diagnostic path before the first consult ends.
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                We combine RAG retrieval, conformal confidence controls, and dynamic interview logic into one
                clinician-facing workflow designed for real uncertainty.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="#"
                  className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-transform duration-300 hover:-translate-y-0.5"
                >
                  Request Live Walkthrough
                </Link>
                <Link
                  href="#"
                  className="inline-flex items-center justify-center rounded-xl border border-border bg-background px-5 py-3 text-sm font-medium transition-colors duration-300 hover:bg-muted"
                >
                  Read Clinical Method
                </Link>
              </div>
            </div>

            <div className="scan-panel rounded-2xl border border-border bg-background/60 p-4 sm:p-5">
              <p className="text-xs tracking-[0.15em] text-muted-foreground uppercase">Live Decision State</p>
              <div className="mt-4 space-y-3">
                {[
                  ["Top differential", "Viral myocarditis", "74%"],
                  ["Most informative next question", "Recent chest discomfort pattern", "High impact"],
                  ["Safety check", "Acute exclusion signals", "Passed"],
                ].map(([k, v, tag]) => (
                  <div key={k} className="rounded-xl border border-border bg-card p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-muted-foreground">{k}</p>
                        <p className="mt-1 text-sm font-medium">{v}</p>
                      </div>
                      <span className="rounded-md border border-border bg-muted px-2 py-1 text-[10px] font-medium text-muted-foreground uppercase">
                        {tag}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="rise-delayed rounded-2xl border border-border bg-card/70 p-4 sm:p-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {metrics.map((metric) => (
              <div key={metric.label} className="rounded-xl border border-border bg-background/60 p-3 sm:p-4">
                <p className="text-2xl font-semibold sm:text-3xl">{metric.value}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">{metric.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-4 sm:gap-5 md:grid-cols-2">
          {features.map((feature, idx) => (
            <article
              key={feature.title}
              className="feature-card rounded-2xl border border-border bg-card p-5 transition-colors duration-300 hover:bg-muted/30 sm:p-6"
              style={{ animationDelay: `${idx * 100 + 120}ms` }}
            >
              <div className="mb-4 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-sm font-semibold">
                0{idx + 1}
              </div>
              <h2 className="text-lg font-semibold sm:text-xl">{feature.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">{feature.detail}</p>
            </article>
          ))}
        </section>

        <section className="rise-delayed rounded-3xl border border-border bg-primary/10 p-6 sm:p-8 md:p-10">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs tracking-[0.2em] text-muted-foreground uppercase">Go Live With Confidence</p>
            <h2 className="mt-3 text-2xl font-semibold text-balance sm:text-3xl md:text-4xl">
              Bring safe, explainable diagnostic support into your care workflow.
            </h2>
            <p className="mt-4 text-sm text-muted-foreground sm:text-base">
              Launch with calibrated retrieval and transparent reasoning trails from day one.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="#"
                className="rounded-xl bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-transform duration-300 hover:-translate-y-0.5"
              >
                Start Pilot
              </Link>
              <Link
                href="#"
                className="rounded-xl border border-border bg-background/80 px-5 py-3 text-sm font-medium transition-colors hover:bg-background"
              >
                Talk to Clinical Team
              </Link>
            </div>
          </div>
        </section>
      </div>

      <style jsx>{`
        .aurora-one {
          animation: drift-one 12s ease-in-out infinite;
        }

        .aurora-two {
          animation: drift-two 14s ease-in-out infinite;
        }

        .rise {
          animation: rise 700ms ease-out both;
        }

        .rise-delayed {
          animation: rise 900ms ease-out both;
        }

        .scan-panel {
          animation: pulse-border 5s ease-in-out infinite;
        }

        .feature-card {
          animation: rise 700ms ease-out both;
        }

        @keyframes drift-one {
          0%,
          100% {
            transform: translate(0, 0) scale(1);
          }
          50% {
            transform: translate(26px, -14px) scale(1.08);
          }
        }

        @keyframes drift-two {
          0%,
          100% {
            transform: translate(0, 0) scale(1);
          }
          50% {
            transform: translate(-22px, 18px) scale(0.93);
          }
        }

        @keyframes rise {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes pulse-border {
          0%,
          100% {
            box-shadow: 0 0 0 0 color-mix(in oklch, var(--primary), transparent 88%);
          }
          50% {
            box-shadow: 0 0 0 10px color-mix(in oklch, var(--primary), transparent 100%);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .aurora-one,
          .aurora-two,
          .rise,
          .rise-delayed,
          .scan-panel,
          .feature-card {
            animation: none !important;
          }
        }
      `}</style>
    </main>
  );
}
