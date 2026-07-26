"use client";

import { useState } from "react";
import { ChevronLeft, X, PanelRightOpen, PanelRightClose } from "lucide-react";
import { cls } from "./utils";
import { GraphView } from "./GraphView";

export function Nodebar({ open, onToggle, graphData }) {
  const [wide, setWide] = useState(false);

  return (
    <aside
      className={cls(
        "hidden lg:flex shrink-0 rounded-l-2xl flex-col border-y border-l border-border bg-card overflow-hidden",
        open ? (wide ? "w-[28rem]" : "w-80") : "w-14 items-center",
      )}
    >
      {/* Header */}
      <div
        className={cls(
          "flex items-center",
          open
            ? "shrink-0 gap-3 justify-between px-5 py-4"
            : "flex-1 justify-center",
        )}
      >
        {open && (
          <span className="text-sm font-semibold tracking-tight text-foreground break-words">
            Graph View
          </span>
        )}

        <div className="flex items-center gap-2">
          {open && (
            <button
              onClick={() => setWide((w) => !w)}
              className="inline-flex items-center justify-center rounded-full py-1.5 px-2.5 border border-border bg-secondary text-muted-foreground hover:border-border hover:text-foreground"
              title={wide ? "Narrow panel" : "Widen panel"}
            >
              {wide ? (
                <PanelRightClose className="h-3.5 w-3.5" />
              ) : (
                <PanelRightOpen className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          <button
            onClick={onToggle}
            className={cls(
              "inline-flex items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground",
              open
                ? "py-1.5 px-3 border border-border bg-secondary hover:border-border"
                : "p-2 border-0 hover:border hover:border-border",
            )}
            aria-label={open ? "Close graph view" : "Open graph view"}
            title={open ? "Close graph view" : "Open graph view"}
          >
            {open ? (
              <X className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Content area */}
      {open && (
        <div className="flex flex-1 flex-col p-5 overflow-hidden">
          <GraphView graphData={graphData} />
        </div>
      )}
    </aside>
  );
}
