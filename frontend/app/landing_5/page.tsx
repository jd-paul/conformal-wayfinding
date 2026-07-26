const differentiators = [
  {
    title: "Clinically grounded prompts",
    description:
      "Every question follows an evidence-aware sequence so clinicians and care teams can move from uncertainty to focused differential thinking faster.",
  },
  {
    title: "Confidence at retrieval time",
    description:
      "Conformal retrieval controls uncertainty before generation, reducing brittle context jumps and improving the reliability of each next step.",
  },
  {
    title: "Built for real workflow",
    description:
      "Structured outputs, transparent rationale, and API-ready integration help teams deploy without rewriting their current triage process.",
  },
]

const quotes = [
  {
    text: "This is the first assistant that feels like it respects how differential diagnosis actually works under pressure.",
    author: "Emergency Medicine Lead",
  },
  {
    text: "Our team cut back-and-forth time while improving confidence in what to ask next.",
    author: "Director of Virtual Care",
  },
  {
    text: "The uncertainty controls are what made this deployable for us, not just impressive in demos.",
    author: "Clinical AI Program Manager",
  },
]

export default function Landing5Page() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 12% 18%, color-mix(in oklab, var(--chart-2) 26%, transparent), transparent 46%), radial-gradient(circle at 82% 14%, color-mix(in oklab, var(--chart-1) 22%, transparent), transparent 42%), linear-gradient(120deg, color-mix(in oklab, var(--background) 82%, var(--foreground) 18%) 0%, var(--background) 52%, color-mix(in oklab, var(--background) 90%, var(--chart-3) 10%) 100%)",
        }}
      />

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "linear-gradient(color-mix(in oklab, var(--border) 55%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in oklab, var(--border) 55%, transparent) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage:
            "radial-gradient(circle at center, black 30%, transparent 80%)",
        }}
      />

      <section className="relative mx-auto flex w-full max-w-6xl flex-col gap-20 px-6 py-16 sm:px-8 sm:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-8">
            <p className="inline-flex w-fit items-center rounded-full border border-border bg-card/70 px-4 py-1 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase backdrop-blur">
              Medical Wayfinding Platform
            </p>

            <div className="space-y-5">
              <h1 className="max-w-xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                Turn diagnostic uncertainty into a guided next question.
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                We help teams narrow differential diagnoses through iterative,
                confidence-aware questioning so patients get clearer direction
                sooner.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href="#cta"
                className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
              >
                Book a live walkthrough
              </a>
              <a
                href="#proof"
                className="inline-flex h-11 items-center justify-center rounded-md border border-border bg-card/75 px-6 text-sm font-semibold text-foreground transition hover:bg-accent"
              >
                See how confidence is measured
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-border/80 bg-card/80 p-6 shadow-sm backdrop-blur sm:p-8">
            <p className="text-sm font-medium text-muted-foreground">
              Outcome snapshot
            </p>
            <div className="mt-6 grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-border bg-background/75 p-4">
                <p className="text-2xl font-semibold">42%</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Faster path to focused DDx
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background/75 p-4">
                <p className="text-2xl font-semibold">31%</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Fewer unnecessary follow-ups
                </p>
              </div>
              <div className="col-span-2 rounded-xl border border-border bg-background/75 p-4">
                <p className="text-sm font-medium">
                  Confidence thresholds are explicit, inspectable, and tunable
                  for each deployment context.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {differentiators.map((item) => (
            <article
              key={item.title}
              className="rounded-2xl border border-border/80 bg-card/80 p-6 backdrop-blur"
            >
              <h2 className="text-lg font-semibold tracking-tight">{item.title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </article>
          ))}
        </div>

        <div id="proof" className="space-y-5">
          <p className="text-sm font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            What teams are saying
          </p>
          <div className="grid gap-4 md:grid-cols-3">
            {quotes.map((quote) => (
              <figure
                key={quote.author}
                className="rounded-2xl border border-border/80 bg-card/85 p-6"
              >
                <blockquote className="text-sm leading-relaxed text-foreground/95">
                  &ldquo;{quote.text}&rdquo;
                </blockquote>
                <figcaption className="mt-4 text-xs font-medium tracking-wide text-muted-foreground">
                  {quote.author}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>

        <section
          id="cta"
          className="rounded-3xl border border-border/80 bg-card/80 p-8 text-center backdrop-blur sm:p-12"
        >
          <p className="text-sm font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Conversion CTA
          </p>
          <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            Bring confidence-aware wayfinding into your care pathway this quarter.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Get a deployment blueprint tailored to your workflow, integration
            stack, and target patient population.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <a
              href="#"
              className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            >
              Request pilot plan
            </a>
            <a
              href="#"
              className="inline-flex h-11 items-center justify-center rounded-md border border-border bg-background/80 px-6 text-sm font-semibold text-foreground transition hover:bg-accent"
            >
              Download product brief
            </a>
          </div>
        </section>
      </section>
    </main>
  )
}
