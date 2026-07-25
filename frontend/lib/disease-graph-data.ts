export interface Symptom {
  id: string;
  name: string;
  present: boolean | null; // true=confirmed, false=denied, null=unknown
}

export interface Disease {
  id: string;
  name: string;
  category: string;
  confidence: number; // 0-1
  symptoms: Symptom[];
  description: string;
  color: string;
}

export const DISEASES: Disease[] = [
  {
    id: "migraine",
    name: "Migraine",
    category: "Neurological",
    confidence: 0.72,
    color: "#60a5fa",
    description: "Recurrent throbbing headache, typically affecting one side of the head.",
    symptoms: [
      { id: "s1", name: "Throbbing pain", present: true },
      { id: "s2", name: "Photophobia", present: true },
      { id: "s3", name: "Nausea", present: true },
      { id: "s4", name: "Aura", present: null },
      { id: "s5", name: "Unilateral", present: true },
      { id: "s6", name: "Phonophobia", present: null },
    ],
  },
  {
    id: "tension",
    name: "Tension Headache",
    category: "Neurological",
    confidence: 0.45,
    color: "#f472b6",
    description: "Dull, aching head pain with a sensation of tightness across forehead.",
    symptoms: [
      { id: "s7", name: "Bilateral pressure", present: false },
      { id: "s8", name: "Mild/moderate", present: null },
      { id: "s9", name: "No nausea", present: true },
      { id: "s10", name: "Band-like pain", present: false },
      { id: "s11", name: "Stress trigger", present: null },
    ],
  },
  {
    id: "cluster",
    name: "Cluster Headache",
    category: "Neurological",
    confidence: 0.31,
    color: "#fbbf24",
    description: "Severe unilateral orbital pain with autonomic features.",
    symptoms: [
      { id: "s12", name: "Periorbital pain", present: false },
      { id: "s13", name: "Tearing", present: false },
      { id: "s14", name: "Nasal congestion", present: null },
      { id: "s15", name: "Restlessness", present: null },
      { id: "s16", name: "Short attacks", present: null },
    ],
  },
  {
    id: "meningitis",
    name: "Meningitis",
    category: "Infectious",
    confidence: 0.18,
    color: "#f87171",
    description: "Inflammation of meninges causing severe headache and neck stiffness.",
    symptoms: [
      { id: "s17", name: "Neck stiffness", present: false },
      { id: "s18", name: "Fever", present: false },
      { id: "s19", name: "Altered mental status", present: false },
      { id: "s20", name: "Kernig sign", present: null },
      { id: "s21", name: "Rash", present: null },
    ],
  },
  {
    id: "sinusitis",
    name: "Sinusitis",
    category: "ENT",
    confidence: 0.28,
    color: "#a78bfa",
    description: "Inflammation of paranasal sinuses causing facial pain and congestion.",
    symptoms: [
      { id: "s22", name: "Facial pressure", present: null },
      { id: "s23", name: "Nasal discharge", present: false },
      { id: "s24", name: "Reduced smell", present: null },
      { id: "s25", name: "Dental pain", present: null },
      { id: "s26", name: "Worse bending", present: null },
    ],
  },
  {
    id: "concussion",
    name: "Concussion",
    category: "Traumatic",
    confidence: 0.15,
    color: "#34d399",
    description: "Mild traumatic brain injury following head trauma.",
    symptoms: [
      { id: "s27", name: "Recent head trauma", present: false },
      { id: "s28", name: "Confusion", present: false },
      { id: "s29", name: "Amnesia", present: null },
      { id: "s30", name: "Dizziness", present: null },
      { id: "s31", name: "Concentration issues", present: null },
    ],
  },
  {
    id: "temporal",
    name: "Temporal Arteritis",
    category: "Vascular",
    confidence: 0.08,
    color: "#fb923c",
    description: "Inflammation of temporal arteries in older adults.",
    symptoms: [
      { id: "s32", name: "Age > 50", present: null },
      { id: "s33", name: "Temporal tenderness", present: false },
      { id: "s34", name: "Jaw claudication", present: null },
      { id: "s35", name: "Vision changes", present: false },
      { id: "s36", name: "ESR elevation", present: null },
    ],
  },
];

import type { GraphData } from "./graph-types";

// Helper: build flat node list from real backend data
export function buildForceGraphNodesFromData(
  graphData: GraphData,
) {
  const nodes: any[] = [];
  const links: any[] = [];

  const scored = graphData.scoredDiseases.slice(0, 5);

  // Central patient node
  nodes.push({
    id: "patient",
    name: "Patient",
    type: "patient",
    val: 8,
    color: "#ffffff",
  });

  scored.forEach((d, idx) => {
    const rank = idx + 1;
    // Rank-based color: bright for #1, gradually dimmer
    const rankColor =
      rank === 1 ? "#f5f5f4"
      : rank === 2 ? "#e7e5e4"
      : rank === 3 ? "#d6d3d1"
      : rank === 4 ? "#c4bfbc"
      : "#a8a29e";

    nodes.push({
      id: d.name,
      name: d.name,
      type: "disease",
      confidence: d.score,
      rank,
      val: 16 - (rank - 1) * 2, // 16, 14, 12, 10, 8 — subtle but clear
      color: rankColor,
      db_b_present: d.db_b_present,
    });

    // Link patient → disease, tiered by score for clear visual differentiation
    links.push({
      source: "patient",
      target: d.name,
      value: d.score >= 0.70 ? 10 + Math.round((d.score - 0.70) * 10)
           : d.score >= 0.40 ? 5 + Math.round((d.score - 0.40) * 8)
           : 2,
      color: "#78716c",
    });

    // Symptom nodes: confirmed + denied, capped
    const allSymptoms = [
      ...d.matching_symptoms
        .slice(0, 5)
        .map((s) => ({ name: s, present: true as const })),
      ...d.denied_symptoms
        .slice(0, 3)
        .map((s) => ({ name: s, present: false as const })),
    ];

    allSymptoms.forEach((s, sIdx) => {
      const sid = `${d.name}--sym-${sIdx}`;
      nodes.push({
        id: sid,
        name: s.name,
        type: "symptom",
        present: s.present,
        parentId: d.name,
        val: 0.5,
        color: s.present ? "#4ade80" : "#f87171",
      });
      links.push({
        source: d.name,
        target: sid,
        value: 1,
        color: s.present ? "#4ade80" : "#f87171",
      });
    });
  });

  return { nodes, links };
}

// Helper: build flat node list for force graphs
export function buildForceGraphNodes(selectedDiseaseId?: string | null) {
  const nodes: any[] = [];
  const links: any[] = [];

  // Central patient node
  nodes.push({
    id: "patient",
    name: "Patient",
    type: "patient",
    val: 8,
    color: "#ffffff",
  });

  DISEASES.forEach((d) => {
    const isSelected = d.id === selectedDiseaseId;
    const isExpanded = selectedDiseaseId === d.id;

    nodes.push({
      id: d.id,
      name: d.name,
      type: "disease",
      category: d.category,
      confidence: d.confidence,
      val: isSelected ? 10 : 5 + d.confidence * 8,
      color: d.color,
      description: d.description,
    });

    // Link disease to patient via shared symptoms (always connected)
    const confirmedCount = d.symptoms.filter((s) => s.present === true).length;
    links.push({
      source: "patient",
      target: d.id,
      value: Math.max(1, confirmedCount),
      color: d.color,
    });

    // Always add symptom nodes (visibility controlled by renderer)
    d.symptoms.forEach((s) => {
      const sid = `${d.id}--${s.id}`;
      nodes.push({
        id: sid,
        name: s.name,
        type: "symptom",
        present: s.present,
        parentId: d.id,
        val: 0.5,
        color:
          s.present === true
            ? "#4ade80"
            : s.present === false
              ? "#f87171"
              : "#a8a29e",
      });
      links.push({
        source: d.id,
        target: sid,
        value: 1,
        color: s.present === true ? "#4ade80" : s.present === false ? "#f87171" : "#57534e",
      });
    });

    // Inter-disease shared-symptom links (only when no disease selected)
    if (!selectedDiseaseId) {
      DISEASES.forEach((other) => {
        if (other.id <= d.id) return;
        const shared = d.symptoms.filter((ds) =>
          other.symptoms.some((os) => os.name === ds.name)
        ).length;
        if (shared > 0) {
          links.push({
            source: d.id,
            target: other.id,
            value: shared,
            color: "#44403c",
          });
        }
      });
    }
  });

  return { nodes, links };
}

// Helper: build React Flow nodes/edges
export function buildReactFlowNodes(selectedDiseaseId?: string | null) {
  const nodes: any[] = [];
  const edges: any[] = [];

  // Center patient
  nodes.push({
    id: "patient",
    type: "patient",
    position: { x: 0, y: 0 },
    data: { label: "Patient" },
  });

  const radius = 250;
  const diseaseCount = DISEASES.length;

  DISEASES.forEach((d, i) => {
    const angle = (i / diseaseCount) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;

    nodes.push({
      id: d.id,
      type: "disease",
      position: { x, y },
      data: { ...d, selected: d.id === selectedDiseaseId },
    });

    edges.push({
      id: `e-patient-${d.id}`,
      source: "patient",
      target: d.id,
      animated: d.confidence > 0.5,
      style: { stroke: d.color },
    });

    if (selectedDiseaseId === d.id) {
      const symptomRadius = 140;
      d.symptoms.forEach((s, j) => {
        const sAngle = (j / d.symptoms.length) * Math.PI * 2 - Math.PI / 2;
        const sx = x + Math.cos(sAngle) * symptomRadius;
        const sy = y + Math.sin(sAngle) * symptomRadius;
        const sid = `${d.id}--${s.id}`;

        nodes.push({
          id: sid,
          type: "symptom",
          position: { x: sx, y: sy },
          data: { ...s, diseaseColor: d.color },
        });

        edges.push({
          id: `e-${d.id}-${sid}`,
          source: d.id,
          target: sid,
          style: {
            stroke:
              s.present === true
                ? "#4ade80"
                : s.present === false
                  ? "#f87171"
                  : "#57534e",
          },
        });
      });
    }
  });

  return { nodes, edges };
}
