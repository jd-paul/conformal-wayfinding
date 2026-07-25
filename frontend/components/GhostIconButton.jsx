import React from "react";

export default function GhostIconButton({ label, children }) {
  return (
    <button
      className="hidden rounded-full border border-stone-800 bg-white/70 p-2 text-stone-200 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 md:inline-flex bg-stone-900/70"
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  );
}
