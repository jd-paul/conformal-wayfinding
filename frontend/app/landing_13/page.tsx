"use client"

import Image from "next/image"
import Link from "next/link"
import { motion } from "framer-motion"
import {
  Activity,
  Brain,
  Gauge,
  MessageSquareText,
  ScanEye,
  ShieldCheck,
} from "lucide-react"

import { Button } from "@/components/ui/button"

const bentoCapabilities = [
  {
    icon: MessageSquareText,
    title: "Plain-language intake",
    body: "Patients describe symptoms naturally. The engine translates free-text into a structured clinical profile.",
  },
  {
    icon: Brain,
    title: "Targeted follow-ups",
    body: "Each next question is chosen to reduce uncertainty fastest, avoiding generic exhaustive checklists.",
  },
  {
    icon: Gauge,
    title: "Calibrated confidence",
    body: "Conformal prediction keeps retrieval sets honest, so every differential comes with explicit coverage bounds.",
  },
  {
    icon: ScanEye,
    title: "Transparent reasoning",
    body: "Every conclusion links back to observed findings, evidence, and the assumptions that shaped it.",
  },
  {
    icon: ShieldCheck,
    title: "Safety-first design",
    body: "Escalation language and red-flag routing surface early when symptoms suggest urgent in-person care.",
  },
]

const workflowSteps = [
  {
    title: "Describe what you feel",
    description:
      "Start with plain language. The system structures symptoms into a compact, evolving case profile.",
  },
  {
    title: "Answer focused questions",
    description:
      "Adaptive follow-ups zero in on the details that most change the differential.",
  },
  {
    title: "Get a confident direction",
    description:
      "Receive a calibrated shortlist of next steps, reasoning included, so decisions are informed.",
  },
]

const trustSignals = [
  {
    metric: "96%",
    label: "retrieval coverage",
    detail: "Confidence-calibrated evidence recall in prototype evaluations.",
  },
  {
    metric: "45s",
    label: "to first follow-up",
    detail: "From first symptom description to a targeted next question.",
  },
  {
    metric: "7",
    label: "guided questions",
    detail: "Average interactions to reach a focused differential on benchmark cases.",
  },
]

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.45,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  },
}

export default function LandingThirteenPage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-0 top-0 h-[28rem] w-[28rem] rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute right-0 top-24 h-80 w-80 rounded-full bg-chart-3/15 blur-3xl" />
        <div className="absolute bottom-0 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-chart-4/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,transparent_0%,transparent_40%,var(--background)_100%)]" />
      </div>

      <section className="mx-auto w-full max-w-7xl px-6 pb-20 pt-16 md:px-10 lg:pt-24">
        <div className="mb-12 max-w-3xl space-y-6">
          <div className="inline-flex items-center rounded-full border border-border bg-card/60 px-4 py-1 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground backdrop-blur">
            Health navigation companion
          </div>

          <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            From first symptom to focused direction.
          </h1>

          <p className="max-w-2xl text-balance text-base leading-relaxed text-muted-foreground sm:text-lg">
            First Opinion turns uncertain health moments into calibrated,
            evidence-aware next steps through adaptive questioning and
            conformal-prediction retrieval.
          </p>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
            <Button asChild size="lg" className="rounded-full px-7 text-sm">
              <Link href="/">Launch assistant</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="rounded-full px-7 text-sm"
            >
              <Link href="/tests">Explore prototype tests</Link>
            </Button>
          </div>
        </div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="grid auto-rows-[minmax(160px,auto)] grid-cols-1 gap-4 md:grid-cols-3 lg:auto-rows-[minmax(200px,auto)]"
        >
          <motion.div
            variants={itemVariants}
            className="group relative col-span-1 row-span-1 flex min-h-[320px] flex-col overflow-hidden rounded-3xl border border-border/60 bg-card/40 p-3 shadow-xl backdrop-blur-md md:col-span-2 md:row-span-2 lg:min-h-[420px]"
          >
            <div className="absolute inset-0 -z-10 bg-gradient-to-br from-primary/10 via-transparent to-chart-3/10 opacity-60 transition-opacity group-hover:opacity-80" />
            <div className="relative h-full w-full overflow-hidden rounded-2xl border border-border/70">
              <Image
                src="/landing/analog-liquid-v4.png"
                alt="First Opinion health navigation companion"
                width={1300}
                height={820}
                priority
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
              />
            </div>
          </motion.div>

          {bentoCapabilities.slice(0, 2).map((capability) => (
            <CapabilityCard key={capability.title} {...capability} />
          ))}

          {bentoCapabilities.slice(2).map((capability) => (
            <CapabilityCard key={capability.title} {...capability} />
          ))}

          <motion.div
            variants={itemVariants}
            className="flex flex-col justify-center rounded-3xl border border-border/60 bg-gradient-to-br from-primary/80 to-primary/60 p-6 text-primary-foreground shadow-lg md:col-span-1"
          >
            <Activity className="mb-4 h-7 w-7" />
            <p className="text-2xl font-semibold">Always-on triage</p>
            <p className="mt-2 text-sm leading-relaxed text-primary-foreground/90">
              24/7 first-opinion guidance before escalation to clinical review.
            </p>
          </motion.div>
        </motion.div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 py-20 md:px-10">
        <div className="mb-10 flex flex-col gap-3">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
            How it works
          </p>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Three steps to a clearer next step
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {workflowSteps.map((step, index) => (
            <article
              key={step.title}
              className="rounded-2xl border border-border/80 bg-card/60 p-6 backdrop-blur-sm"
            >
              <p className="mb-4 inline-flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">
                {index + 1}
              </p>
              <h3 className="mb-3 text-xl font-semibold">{step.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {step.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 py-20 md:px-10">
        <div className="mb-10 flex flex-col gap-3">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Why teams trust it
          </p>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Transparent, measurable, and safety-first
          </h2>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          {trustSignals.map((signal) => (
            <article
              key={signal.label}
              className="rounded-2xl border border-border/80 bg-card/60 p-6 backdrop-blur-sm"
            >
              <p className="text-4xl font-semibold tracking-tight">
                {signal.metric}
              </p>
              <p className="mt-1 text-base font-medium">{signal.label}</p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {signal.detail}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 pb-24 md:px-10">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-r from-card to-secondary/40 p-8 sm:p-10 md:p-12">
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-primary/15 blur-3xl" />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
                Get started
              </p>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Give patients a safer first step
              </h2>
              <p className="text-muted-foreground">
                Replace static forms with adaptive medical wayfinding that
                turns symptoms into confident, explainable direction.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="rounded-full px-7">
                <Link href="/">Start now</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-full px-7"
              >
                <Link href="/test">Open sandbox</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

function CapabilityCard({
  icon: Icon,
  title,
  body,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  body: string
}) {
  return (
    <motion.div
      variants={itemVariants}
      className="group relative flex flex-col justify-between rounded-3xl border border-border/60 bg-card/40 p-6 shadow-lg backdrop-blur-md transition-colors hover:bg-card/60"
    >
      <div className="absolute inset-0 -z-10 rounded-3xl bg-gradient-to-br from-primary/5 to-chart-3/5 opacity-0 transition-opacity group-hover:opacity-100" />
      <div>
        <div className="mb-4 inline-flex items-center justify-center rounded-xl bg-secondary/80 p-2.5 text-secondary-foreground">
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="mb-2 text-lg font-semibold">{title}</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
      </div>
    </motion.div>
  )
}
