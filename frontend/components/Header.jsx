"use client";
import {
  Asterisk,
  Menu,
  Stethoscope,
  Eye,
  Heart,
  Activity,
  FlaskConical,
  Droplets,
  ShieldCheck,
} from "lucide-react";

const DOMAIN_MAP = {
  null: { label: "General", icon: Stethoscope },
  undefined: { label: "General", icon: Stethoscope },
  ophthalmology: { label: "Ophthalmology", icon: Eye },
  cardiology: { label: "Cardiology", icon: Heart },
  oncology: { label: "Oncology", icon: Activity },
  endocrinology: { label: "Endocrinology", icon: FlaskConical },
  nephrology: { label: "Nephrology", icon: Droplets },
};

export default function Header({
  sidebarCollapsed,
  setSidebarOpen,
  domain,
  confidenceInput,
}) {
  const domainInfo = DOMAIN_MAP[domain] || DOMAIN_MAP.null;
  const DomainIcon = domainInfo.icon;

  return (
    <div className="shrink-0 z-30 flex items-center gap-3 px-5 py-4">
      {/* Mobile sidebar toggle */}
      <button
        onClick={() => setSidebarOpen(true)}
        className="md:hidden inline-flex items-center justify-center rounded-lg p-1.5 hover:bg-stone-800"
        aria-label="Open sidebar"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Brand */}
      <div className="flex min-w-0 items-center gap-2">
        <div className="shrink-0 grid h-6 w-6 place-items-center rounded-lg bg-linear-to-br from-stone-300 to-stone-700 text-white shadow-sm">
          <Asterisk className="h-3 w-3" />
        </div>
        <span className="text-sm font-semibold tracking-tight text-stone-200 break-words">
          Medical Wayfinding Conformal RAG
        </span>
      </div>

      <div className="ml-auto shrink-0 flex items-center gap-2">
        {confidenceInput && (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] text-stone-300 rounded-full border border-stone-700 bg-stone-800 py-1.5 px-3">
            <ShieldCheck className="h-3.5 w-3.5" />
            CP {confidenceInput}
          </span>
        )}
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] text-stone-300 rounded-full border border-stone-700 bg-stone-800 py-1.5 px-3">
          <DomainIcon className="h-3.5 w-3.5" />
          {domainInfo.label}
        </span>
      </div>
    </div>
  );
}
