import React, { useState, useEffect } from "react";
import { Sun, Moon } from "lucide-react";

export default function ThemeToggle({ theme, setTheme }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <button
      className="flex w-full items-center gap-3 rounded-xl border border-stone-800 bg-stone-950 px-3 py-2.5 text-sm hover:bg-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-500/30 transition-colors"
      onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
      aria-label="Toggle theme"
      title="Toggle theme"
    >
      <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-stone-800">
        {mounted && (theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />)}
      </div>
      <span className="font-medium">{mounted ? (theme === "dark" ? "Light mode" : "Dark mode") : ""}</span>
    </button>
  );
}
