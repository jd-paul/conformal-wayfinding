import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  Brain,
  Check,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
} from "lucide-react"

import { Button } from "@/components/ui/button"

const socialFaces = ["DR", "MS", "EK", "JL", "AT"]

const launchHighlights = [
  "Plain-language symptom entry",
  "Adaptive follow-up questions",
  "Calibrated confidence bands",
  "Transparent retrieval rationale",
]

const valueProps = [
  {
    icon: MessageCircle,
    title: "Describe symptoms naturally",
    body: "Patients type what they feel in everyday language. The engine structures the case without forcing clinical jargon.",
  },
  {
    icon: Target,
    title: "Targeted questioning",
    body: "Every follow-up is chosen to shrink the differential fastest, skipping irrelevant checklists.",
  },
  {
    icon: Brain,
    title: "Conformal retrieval",
    body: "Retrieval sets come with explicit confidence bounds so uncertainty stays visible, not hidden.",
  },
  {
    icon: ShieldCheck,
    title: "Safety-first design",
    body: "Urgent signals trigger clear escalation guidance before the conversation continues.",
  },
]

const trustMetrics = [
  { value: "#1", label: "Product of the Day", detail: "Medical Wayfinding category" },
  { value: "2,000+", label: "early clinicians", detail: "Signed up for the beta waitlist" },
  { value: "4.9/5", label: "average rating", detail: "From safety review evaluations" },
]

const navItems = ["Product", "Clinical", "Pricing", "Resources"]

export default function LandingTwentyPage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
      <div className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-10">
        <header className="sticky top-4 z-30 mb-8">
          <div className="rounded-2xl border border-border bg-background/85 px-4 py-3 shadow-lg backdrop-blur-sm sm:px-6">
            <nav className="flex items-center justify-between gap-4">
              <Link href="/" className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-chart-2" />
                <span className="text-sm font-semibold tracking-[0.14em]">FIRST OPINION</span>
              </Link>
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
                <Link href="/">Book Demo</Link>
              </Button>
            </nav>
          </div>
        </header>
      </div>

      {/* ambient launch glow */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-0 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-chart-5/15 blur-3xl" />
        <div className="absolute -right-20 top-40 h-80 w-80 rounded-full bg-chart-2/15 blur-3xl" />
        <div className="absolute bottom-20 left-0 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,transparent_0%,var(--background)_75%)]" />
      </div>

      {/* hero */}
      <section className="mx-auto flex w-full max-w-6xl flex-col items-center px-6 pb-16 pt-20 text-center md:px-10 md:pt-28">
        {/* bright badge */}
        <div className="inline-flex items-center gap-2 rounded-full bg-chart-5 px-4 py-1.5 text-sm font-semibold text-white shadow-lg shadow-chart-5/20">
          <Sparkles className="size-4" />
          <span>Launching today on Product Hunt</span>
        </div>

        {/* huge headline */}
        <h1 className="mt-8 max-w-4xl text-balance text-5xl font-bold tracking-tight sm:text-6xl md:text-7xl lg:text-8xl">
          Your first opinion, finally clear.
        </h1>

        <p className="mt-6 max-w-2xl text-balance text-lg leading-relaxed text-muted-foreground sm:text-xl">
          First Opinion turns vague symptoms into a focused, evidence-aware differential diagnosis
          through adaptive questioning and conformal-prediction retrieval.
        </p>

        {/* CTAs */}
        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button
            asChild
            size="lg"
            className="rounded-full bg-primary px-8 text-primary-foreground hover:bg-primary/90"
          >
            <Link href="/">
              Try the assistant
              <ArrowRight className="ml-1 size-4" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="rounded-full border-border bg-card px-8 hover:bg-accent hover:text-accent-foreground"
          >
            <Link href="/tests">Explore prototype tests</Link>
          </Button>
        </div>

        {/* social-proof row */}
        <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
          <div className="flex -space-x-2.5">
            {socialFaces.map((initials, i) => (
              <div
                key={initials}
                className="flex size-10 items-center justify-center rounded-full border-2 border-background bg-secondary text-xs font-bold text-secondary-foreground shadow-sm"
                style={{ zIndex: socialFaces.length - i }}
              >
                {initials}
              </div>
            ))}
          </div>
          <div className="flex flex-col items-center sm:items-start">
            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className="size-4 fill-chart-5 text-chart-5"
                />
              ))}
              <span className="ml-1 text-sm font-semibold">4.9/5</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Loved by 2,000+ early clinicians and safety reviewers
            </p>
          </div>
        </div>

        {/* image in rounded container */}
        <div className="relative mt-16 w-full max-w-5xl">
          <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-tr from-chart-5/30 via-chart-2/20 to-primary/30 blur-2xl" />
          <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-2 shadow-2xl">
            <Image
              src="/landing/ui-container.png"
              alt="First Opinion health navigation companion"
              width={1300}
              height={820}
              priority
              className="h-auto w-full rounded-2xl border border-border/60"
            />
          </div>
        </div>
      </section>

      {/* launch highlights */}
      <section className="mx-auto w-full max-w-6xl px-6 py-10 md:px-10">
        <div className="flex flex-wrap items-center justify-center gap-4">
          {launchHighlights.map((item) => (
            <div
              key={item}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-4 py-2 text-sm text-muted-foreground"
            >
              <Check className="size-4 text-chart-2" />
              {item}
            </div>
          ))}
        </div>
      </section>

      {/* value props */}
      <section className="mx-auto w-full max-w-7xl px-6 py-20 md:px-10">
        <div className="mb-12 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Why clinicians are paying attention
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            Built for uncertainty.
          </h2>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {valueProps.map((prop) => (
            <article
              key={prop.title}
              className="rounded-2xl border border-border bg-card/70 p-6 transition-colors hover:bg-card"
            >
              <div className="mb-4 inline-flex rounded-xl bg-secondary p-3 text-secondary-foreground">
                <prop.icon className="size-6" />
              </div>
              <h3 className="mb-2 text-lg font-semibold">{prop.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {prop.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* trust / social proof metrics */}
      <section className="mx-auto w-full max-w-7xl px-6 py-20 md:px-10">
        <div className="rounded-3xl border border-border bg-card/70 p-8 sm:p-12">
          <div className="mb-10 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Trusted by early reviewers
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Numbers that matter.
            </h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-3">
            {trustMetrics.map((metric) => (
              <article
                key={metric.label}
                className="rounded-2xl border border-border/80 bg-background/60 p-6 text-center"
              >
                <p className="text-4xl font-bold text-foreground sm:text-5xl">
                  {metric.value}
                </p>
                <p className="mt-1 font-semibold">{metric.label}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {metric.detail}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* final CTA */}
      <section className="mx-auto w-full max-w-7xl px-6 pb-24 md:px-10">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-chart-5/20 via-card to-chart-2/10 p-8 sm:p-12">
          <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-chart-5/20 blur-3xl" />
          <div className="absolute -bottom-10 -left-10 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative flex flex-col items-center gap-8 text-center">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Join the launch
              </p>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                Get your first opinion today.
              </h2>
              <p className="mx-auto max-w-xl text-muted-foreground">
                Start with symptoms, answer a few guided questions, and see how
                calibrated confidence changes the way you navigate care.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="rounded-full bg-primary px-8 text-primary-foreground hover:bg-primary/90"
              >
                <Link href="/">Start now</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="rounded-full border-border bg-card px-8 hover:bg-accent hover:text-accent-foreground"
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
