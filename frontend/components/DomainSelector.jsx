"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Stethoscope, Eye, Heart, Activity, FlaskConical, Droplets, ShieldCheck } from "lucide-react";

const DOMAINS = [
  { key: null, label: "General (auto-detect)", icon: Stethoscope },
  { key: "ophthalmology", label: "Ophthalmology (Eye)", icon: Eye },
  { key: "cardiology", label: "Cardiology (Heart)", icon: Heart },
  { key: "oncology", label: "Oncology (Cancer)", icon: Activity },
  { key: "endocrinology", label: "Endocrinology & Metabolism", icon: FlaskConical },
  { key: "nephrology", label: "Nephrology & Urology", icon: Droplets },
];

const CONFIDENCE_OPTIONS = [
  { value: "95%", label: "95% coverage", description: "Conservative — fewer diseases, higher certainty" },
  { value: "90%", label: "90% coverage", description: "Balanced — moderate set size" },
  { value: "85%", label: "85% coverage", description: "Exploratory — broader differential" },
];

export default function DomainSelector({ open, onSelect, onCancel }) {
  const [step, setStep] = useState("domain");
  const [selectedDomain, setSelectedDomain] = useState(null);

  function handleDomainSelect(domainKey) {
    setSelectedDomain(domainKey);
    setStep("confidence");
  }

  function handleConfidenceSelect(confidence) {
    onSelect(selectedDomain, confidence);
    setStep("domain");
    setSelectedDomain(null);
  }

  function handleBack() {
    setStep("domain");
    setSelectedDomain(null);
  }

  function handleClose(isOpen) {
    if (!isOpen) {
      onCancel();
      setStep("domain");
      setSelectedDomain(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md bg-card border-border text-foreground">
        {step === "domain" && (
          <>
            <DialogHeader>
              <DialogTitle className="text-foreground">Select Medical Domain</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Choose a specialty to focus the diagnostic scope, or leave it on General for
                auto-detection.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-2 mt-2">
              {DOMAINS.map((domain) => {
                const Icon = domain.icon;
                return (
                  <Button
                    key={domain.key ?? "general"}
                    variant="outline"
                    className="justify-start gap-3 h-auto py-3 px-4 border-border bg-secondary/50 hover:bg-secondary hover:border-border text-foreground"
                    onClick={() => handleDomainSelect(domain.key)}
                  >
                    <Icon className="size-5 shrink-0 text-muted-foreground" />
                    <span className="text-sm font-medium">{domain.label}</span>
                  </Button>
                );
              })}
            </div>
          </>
        )}

        {step === "confidence" && (
          <>
            <DialogHeader>
              <DialogTitle className="text-foreground">Select Conformal Coverage</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Higher coverage means a stricter filter — fewer candidate diseases, but higher
                probability the true diagnosis is included.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-2 mt-2">
              {CONFIDENCE_OPTIONS.map((opt) => (
                <Button
                  key={opt.value}
                  variant="outline"
                  className="justify-start gap-3 h-auto py-3 px-4 border-border bg-secondary/50 hover:bg-secondary hover:border-border text-foreground"
                  onClick={() => handleConfidenceSelect(opt.value)}
                >
                  <ShieldCheck className="size-5 shrink-0 text-muted-foreground" />
                  <div className="text-left">
                    <div className="text-sm font-medium">{opt.label}</div>
                    <div className="text-xs text-muted-foreground">{opt.description}</div>
                  </div>
                </Button>
              ))}
            </div>

            <button
              onClick={handleBack}
              className="mt-2 text-xs text-muted-foreground hover:text-muted-foreground transition-colors"
            >
              ← Back to domain selection
            </button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
