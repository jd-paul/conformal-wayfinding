"use client";
import { useState } from "react";
import Image from "next/image";
import {
  PanelLeftClose,
  PanelLeftOpen,
  SearchIcon,
  Plus,
  FlaskConical,
} from "lucide-react";
import ConversationRow from "./ConversationRow";

import { cls } from "./utils";

export default function Sidebar({
  open,
  onClose,
  conversations = [],
  selectedId,
  onSelect,
  togglePin,
  onRename,
  onDelete,
  createNewChat,
  onSimulationMode,
  sidebarCollapsed = false,
  setSidebarCollapsed = () => {},
}) {
  const [query, setQuery] = useState("");

  const sorted = [...conversations].sort((a, b) => {
    // Pinned first
    if (a.pinned !== b.pinned) return b.pinned ? 1 : -1;
    // Then most recent
    const dateA = new Date(a.updatedAt || 0).getTime();
    const dateB = new Date(b.updatedAt || 0).getTime();
    return dateB - dateA;
  });
  const filtered = query.trim()
    ? sorted.filter((c) => c.title?.toLowerCase().includes(query.toLowerCase()))
    : sorted;

  // Collapsed strip — desktop only
  if (sidebarCollapsed) {
    return (
      <aside className="hidden md:flex h-full w-14 shrink-0 flex-col items-center bg-background py-3 gap-2">
        <button
          onClick={() => setSidebarCollapsed(false)}
          className="rounded-xl p-2 hover:bg-secondary"
          aria-label="Open sidebar"
        >
          <PanelLeftOpen className="h-5 w-5" />
        </button>
        <button
          onClick={createNewChat}
          className="rounded-xl p-2 hover:bg-secondary"
          title="New Chat"
        >
          <Plus className="h-5 w-5" />
        </button>
        <button
          onClick={onSimulationMode}
          className="rounded-xl p-2 hover:bg-secondary"
          title="Simulation Mode"
        >
          <FlaskConical className="h-5 w-5" />
        </button>
      </aside>
    );
  }

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={cls(
          "z-50 flex h-full w-64 shrink-0 flex-col bg-background",
          // Mobile: fixed drawer, toggled by `open`
          "fixed inset-y-0 left-0 transition-transform duration-200 md:static md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full md:translate-x-0",
        )}
      >
        {/* Header */}
        <div className="flex items-center gap-2 px-4 py-4">
          <div className="relative h-8 w-8 overflow-hidden rounded-xl shadow-sm">
            <Image
              src="/icon.svg"
              alt="First Opinion"
              fill
              className="object-contain"
              priority
            />
          </div>
          <span className="text-sm font-semibold tracking-tight">
            First Opinion
          </span>
          <div className="ml-auto">
            {/* Desktop: collapse to strip */}
            <button
              onClick={() => setSidebarCollapsed(true)}
              className="hidden rounded-xl p-2 hover:bg-secondary md:block"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="h-5 w-5" />
            </button>
            {/* Mobile: close drawer */}
            <button
              onClick={onClose}
              className="rounded-xl p-2 hover:bg-secondary md:hidden"
              aria-label="Close sidebar"
            >
              <PanelLeftClose className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Search + New Chat */}
        <div className="flex flex-col gap-2.5 px-4 pb-4">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search conversations…"
              className="w-full rounded-full border border-border bg-secondary py-2 pl-9 pr-4 text-sm outline-none placeholder:text-muted-foreground transition-all focus:border-ring focus:ring-ring/20"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={createNewChat}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-secondary px-4 py-2.5 text-xs font-medium text-foreground shadow-sm hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <Plus className="h-4 w-4" /> New Chat
            </button>
            <button
              onClick={onSimulationMode}
              className="flex items-center justify-center gap-2 rounded-full border border-border bg-secondary px-3 py-2.5 text-xs font-medium text-foreground shadow-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
              title="Simulation Mode"
            >
              <FlaskConical className="h-4 w-4" />
              <span className="hidden sm:inline">Simulate</span>
            </button>
          </div>
        </div>

        {/* Conversation list */}
        <nav className="scrollbar-stone flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 pb-3">
          {filtered.length === 0 ? (
            <p className="mt-4 text-center text-xs text-muted-foreground">
              {query ? "No matches found." : "No conversations yet."}
            </p>
          ) : (
            filtered.map((c) => (
              <ConversationRow
                key={c.id}
                data={c}
                active={c.id === selectedId}
                onSelect={() => {
                  onSelect(c.id);
                  onClose();
                }}
                onTogglePin={() => togglePin?.(c.id)}
                onRename={(id, title) => onRename?.(id, title)}
                onDelete={(id) => onDelete?.(id)}
              />
            ))
          )}
        </nav>

        {/* Footer */}
        <div className="px-4 py-3">
          <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5">
            <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-muted">
              <span className="text-[10px] font-bold text-foreground">JP</span>
            </div>
            <span className="text-sm font-medium text-foreground">
              John Paul D.
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
