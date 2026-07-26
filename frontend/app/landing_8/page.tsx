import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const pillars = [
  {
    title: "Signal-Aware Intake",
    description:
      "Capture nuanced symptom context with structured prompts that stay focused and clinically legible.",
    stat: "3x faster triage",
  },
  {
    title: "Confidence-Checked Retrieval",
    description:
      "Conformal retrieval gates low-confidence evidence before it reaches diagnostic reasoning.",
    stat: "Predictable precision",
  },
  {
    title: "Iterative Differential Narrowing",
    description:
      "Each follow-up question is selected to reduce uncertainty and move the case toward a safe endpoint.",
    stat: "Fewer dead-end questions",
  },
];

const workflow = [
  {
    step: "01",
    title: "Capture the presenting picture",
    detail:
      "Patient context and initial symptoms are normalized into a machine-readable case summary.",
  },
  {
    step: "02",
    title: "Retrieve and calibrate",
    detail:
      "Potential evidence is ranked and calibrated so only supported signals are allowed through.",
  },
  {
    step: "03",
    title: "Ask discriminative follow-ups",
    detail:
      "The agent asks targeted questions that maximize expected diagnostic information gain.",
  },
  {
    step: "04",
    title: "Converge with rationale",
    detail:
      "Top differentials and confidence traces are returned with transparent decision support.",
  },
];

const socialProof = [
  {
    quote:
      "The workflow feels like a strong resident: methodical, evidence-first, and surprisingly fast.",
    name: "Clinical Advisor",
    org: "Urgent Care Pilot",
  },
  {
    quote:
      "Confidence calibration changed how we review outputs. We can see where uncertainty actually lives.",
    name: "Data Science Lead",
    org: "Digital Health Team",
  },
  {
    quote:
      "This is the first diagnostic assistant our staff trusted after one session.",
    name: "Operations Director",
    org: "Regional Clinic Network",
  },
];

export default function Landing8Page() {
  return (
    <main className="relative overflow-x-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-16 h-72 w-72 rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute right-[-80px] top-72 h-80 w-80 rounded-full bg-chart-2/20 blur-3xl" />
        <div className="absolute bottom-10 left-1/3 h-64 w-64 rounded-full bg-chart-4/20 blur-3xl" />
      </div>

      <section className="relative mx-auto max-w-6xl px-6 pb-16 pt-20 sm:pb-20 sm:pt-24">
        <div className="rounded-3xl border border-border/70 bg-card/80 p-8 shadow-2xl shadow-black/15 backdrop-blur-xl sm:p-12">
          <Badge variant="outline" className="mb-5 border-border/80 bg-background/70">
            Medical Wayfinding Platform
          </Badge>
          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            High-clarity clinical decision support built for uncertain cases.
          </h1>
          <p className="mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">
            Navigate from messy symptom narratives to actionable differentials
            using retrieval confidence checks, focused questioning, and
            transparent rationale.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" className="shadow-lg shadow-primary/20" asChild>
              <Link href="/">Launch Workspace</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/tests">Explore Evidence Graph</Link>
            </Button>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-border/70 bg-background/70 p-4">
              <p className="text-2xl font-semibold">94%</p>
              <p className="text-sm text-muted-foreground">Triage alignment</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-background/70 p-4">
              <p className="text-2xl font-semibold">18s</p>
              <p className="text-sm text-muted-foreground">Median next question</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-background/70 p-4">
              <p className="text-2xl font-semibold">24/7</p>
              <p className="text-sm text-muted-foreground">Consistent reasoning path</p>
            </div>
          </div>
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-6 py-10 sm:py-12">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Product pillars
          </h2>
          <p className="text-sm text-muted-foreground">Built for startup speed and clinical rigor</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {pillars.map((pillar) => (
            <article
              key={pillar.title}
              className="rounded-2xl border border-border/70 bg-card/75 p-6 backdrop-blur-xl"
            >
              <p className="mb-4 inline-flex rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
                {pillar.stat}
              </p>
              <h3 className="text-xl font-semibold">{pillar.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {pillar.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-6 py-10 sm:py-14">
        <div className="rounded-3xl border border-border/70 bg-card/80 p-8 backdrop-blur-xl sm:p-10">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Workflow steps
          </h2>
          <div className="mt-7 grid gap-4 md:grid-cols-2">
            {workflow.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-border/70 bg-background/70 p-5"
              >
                <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground">
                  STEP {item.step}
                </p>
                <h3 className="mt-2 text-lg font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-6 py-10 sm:py-14">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Social proof
        </h2>
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {socialProof.map((item) => (
            <figure
              key={item.name}
              className="rounded-2xl border border-border/70 bg-card/75 p-6 backdrop-blur-xl"
            >
              <blockquote className="text-sm leading-relaxed text-foreground/90">
                "{item.quote}"
              </blockquote>
              <figcaption className="mt-5 text-sm">
                <span className="font-medium">{item.name}</span>
                <span className="text-muted-foreground">, {item.org}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-6 pb-20 pt-10 sm:pb-24 sm:pt-14">
        <div className="rounded-3xl border border-primary/35 bg-primary/10 p-8 backdrop-blur-xl sm:p-10">
          <h2 className="max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">
            Ready to launch a safer, faster diagnostic flow?
          </h2>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
            Bring confidence-calibrated retrieval and guided differential
            reasoning into your next clinical product sprint.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" asChild>
              <Link href="/">Get Started</Link>
            </Button>
            <Button size="lg" variant="secondary" asChild>
              <Link href="/tests">View Demo Surface</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
