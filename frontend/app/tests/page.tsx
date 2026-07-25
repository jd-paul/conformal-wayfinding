"use client";

import Link from "next/link";

const tests = [
  {
    path: "/test",
    title: "Disease Graph",
    desc: "Constrained neuron field with Canvas rendering, particle streaks, and organic dendrites.",
    tags: ["canvas", "constrained", "neurons"],
  },
];

export default function TestsPage() {
  return (
    <div className="min-h-screen bg-stone-950 text-stone-100">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="mb-2 text-3xl font-bold tracking-tight">
          Disease Graph
        </h1>
        <p className="mb-8 text-stone-400">
          Interactive disease-symptom visualization. Click the card below to explore.
        </p>

        <div className="space-y-4">
          {tests.map((t) => (
            <Link
              key={t.path}
              href={t.path}
              className="group block rounded-2xl border border-stone-800 bg-stone-900 p-6 transition-colors hover:border-stone-600 hover:bg-stone-800/50"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold group-hover:text-white">
                    {t.title}
                  </h2>
                  <p className="mt-1 text-sm text-stone-400">{t.desc}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {t.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-stone-800 px-2.5 py-0.5 text-xs text-stone-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <span className="shrink-0 text-xl text-stone-500 transition-colors group-hover:text-stone-300">
                  →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
