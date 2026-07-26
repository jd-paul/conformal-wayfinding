"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Eye, Heart, Activity, FlaskConical, Droplets } from "lucide-react";

const SIMULATION_DISEASES = [
  {
    key: "Glaucoma",
    domain: "ophthalmology",
    label: "Glaucoma",
    domainLabel: "Ophthalmology",
    icon: Eye,
  },
  {
    key: "Heart Attack",
    domain: "cardiology",
    label: "Heart Attack",
    domainLabel: "Cardiology",
    icon: Heart,
  },
  {
    key: "Breast Cancer",
    domain: "oncology",
    label: "Breast Cancer",
    domainLabel: "Oncology",
    icon: Activity,
  },
  {
    key: "Diabetes",
    domain: "endocrinology",
    label: "Diabetes",
    domainLabel: "Endocrinology",
    icon: FlaskConical,
  },
  {
    key: "Kidney Disease",
    domain: "nephrology",
    label: "Kidney Disease",
    domainLabel: "Nephrology",
    icon: Droplets,
  },
];

export default function SimulationSelector({ open, onSelect, onCancel }) {
  function handleClose(isOpen) {
    if (!isOpen) {
      onCancel();
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md bg-card border-border text-foreground">
        <DialogHeader>
          <DialogTitle className="text-foreground">Simulation Mode</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Select a disease to simulate an automated patient conversation. One
            representative disease from each domain.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-2 mt-2">
          {SIMULATION_DISEASES.map((disease) => {
            const Icon = disease.icon;
            return (
              <Button
                key={disease.key}
                variant="outline"
                className="justify-start gap-3 h-auto py-3 px-4 border-border bg-secondary/50 hover:bg-secondary hover:border-border text-foreground"
                onClick={() => onSelect(disease.key, disease.domain)}
              >
                <Icon className="size-5 shrink-0 text-muted-foreground" />
                <div className="text-left">
                  <div className="text-sm font-medium">{disease.label}</div>
                  <div className="text-xs text-muted-foreground">
                    {disease.domainLabel}
                  </div>
                </div>
              </Button>
            );
          })}
        </div>

        <div className="mt-2 text-xs text-muted-foreground">
          Simulates an <span className="text-muted-foreground font-medium">accurate</span> patient
          persona across up to 6 turns. The session will be saved and graphed like any
          other conversation.
        </div>
      </DialogContent>
    </Dialog>
  );
}
