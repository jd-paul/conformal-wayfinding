"use client";

import React, {
  useRef,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";
import dynamic from "next/dynamic";
import {
  buildForceGraphNodes,
  buildForceGraphNodesFromData,
  DISEASES,
} from "../lib/disease-graph-data";
import type { GraphData } from "../lib/graph-types";
import { cls } from "./utils";

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), {
  ssr: false,
});

const IS_MOCK = process.env.NEXT_PUBLIC_MOCK_GRAPH === "true";

const MARGIN = 50;

// ── Mock data (original style) ──────────────────────────────────────────────
const MOCK_PATIENT = {
  confirmed: [
    "Throbbing pain",
    "Photophobia",
    "Nausea",
    "Unilateral headache",
    "Worsens with activity",
  ],
  denied: [
    "Bilateral pressure",
    "Band-like pain",
    "Neck stiffness",
    "Fever",
    "Recent head trauma",
  ],
  candidates: ["Migraine", "Tension Headache", "Cluster Headache"],
  ruledOut: ["Meningitis", "Concussion", "Temporal Arteritis"],
  summary:
    "35-year-old presenting with severe unilateral throbbing headache, photophobia, and nausea. No fever or neck stiffness. Symptoms most consistent with migraine.",
};

// ── Real-data fallback ──────────────────────────────────────────────────────
const REAL_FALLBACK = {
  summary:
    "Your diagnostic graph will appear here once the conversation begins.",
  confirmed: [],
  denied: [],
  candidates: [],
  ruledOut: [],
};

interface GraphViewProps {
  graphData: GraphData | null;
}

export function GraphView({ graphData }: GraphViewProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<any>(null);
  const [selectedDiseaseId, setSelectedDiseaseId] = useState<string | null>(
    null,
  );
  const selectedRef = useRef<string | null>(null);
  const selectedTypeRef = useRef<"patient" | "disease" | null>("patient");
  const [hoveredNode, setHoveredNode] = useState<any>(null);
  const hoveredNodeRef = useRef<any>(null);
  const [dims, setDims] = useState({ w: 260, h: 260 });
  const timeRef = useRef<number>(0);
  const rafRef = useRef<number>(0);
  const [showRuledOut, setShowRuledOut] = useState(false);
  const [selectedTurnIndex, setSelectedTurnIndex] = useState<number>(-1); // -1 = latest

  // Reset to latest turn when new data arrives
  useEffect(() => {
    setSelectedTurnIndex(-1);
  }, [graphData?.turn]);

  const analysisHistory = graphData?.analysisHistory || [];
  const hasHistory = analysisHistory.length > 1;
  const displayGraphData =
    selectedTurnIndex >= 0 && analysisHistory[selectedTurnIndex]
      ? analysisHistory[selectedTurnIndex]
      : graphData;

  const goToPreviousTurn = useCallback(() => {
    if (selectedTurnIndex === -1) {
      if (analysisHistory.length > 1) {
        setSelectedTurnIndex(analysisHistory.length - 2);
      }
    } else if (selectedTurnIndex > 0) {
      setSelectedTurnIndex(selectedTurnIndex - 1);
    }
  }, [selectedTurnIndex, analysisHistory]);

  const goToNextTurn = useCallback(() => {
    if (selectedTurnIndex === -1) return;
    const lastHistoryIndex = analysisHistory.length - 2;
    if (selectedTurnIndex < lastHistoryIndex) {
      setSelectedTurnIndex(selectedTurnIndex + 1);
    } else {
      setSelectedTurnIndex(-1);
    }
  }, [selectedTurnIndex, analysisHistory]);

  // ── Graph data: mock or real ─────────────────────────────────────────────
  // NOTE: selectedDiseaseId is intentionally NOT a dependency.
  // Rebuilding graphData on every click resets the force-graph animation.
  // Selection visuals are handled purely in the canvas renderer.
  const data = useMemo(() => {
    if (IS_MOCK) {
      const d = buildForceGraphNodes(null);
      const patient = d.nodes.find((n: any) => n.type === "patient");
      if (patient) {
        patient.fx = 0;
        patient.fy = 0;
      }
      return d;
    }
    if (displayGraphData && displayGraphData.scoredDiseases.length > 0) {
      const d = buildForceGraphNodesFromData(displayGraphData as GraphData);
      const patient = d.nodes.find((n: any) => n.type === "patient");
      if (patient) {
        patient.fx = 0;
        patient.fy = 0;
      }
      return d;
    }
    const d = buildForceGraphNodes(null);
    const patient = d.nodes.find((n: any) => n.type === "patient");
    if (patient) {
      patient.fx = 0;
      patient.fy = 0;
    }
    return d;
  }, [displayGraphData]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setDims({ w: Math.floor(r.width), h: Math.floor(r.height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const loop = (now: number) => {
      timeRef.current = now / 1000;
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  useEffect(() => {
    if (!graphRef.current) return;
    let raf = 0;
    const center = () => {
      raf = requestAnimationFrame(() => {
        if (graphRef.current) {
          graphRef.current.centerAt(0, 0, 0);
          graphRef.current.zoom(1, 0);
        }
      });
    };
    center();
    return () => cancelAnimationFrame(raf);
  }, [dims.w, dims.h]);

  const handleNodeClick = useCallback((node: any) => {
    if (node.type === "disease") {
      const next = selectedRef.current === node.id ? null : node.id;
      selectedRef.current = next;
      selectedTypeRef.current = next ? "disease" : null;
      setSelectedDiseaseId(next);
    } else if (node.type === "patient") {
      selectedRef.current = null;
      selectedTypeRef.current = "patient";
      setSelectedDiseaseId(null);
    }
  }, []);

  const handleNodeHover = useCallback((node: any) => {
    setHoveredNode(node || null);
    hoveredNodeRef.current = node || null;
  }, []);

  // ── Canvas renderers: MOCK vs REAL ───────────────────────────────────────

  const BOX_SIZE = 200;

  const onRenderFramePre = useCallback(
    (ctx: CanvasRenderingContext2D, globalScale: number) => {
      const halfW = Math.floor(dims.w / 2);
      const halfH = Math.floor(dims.h / 2);
      const r = Math.max(1, 12 / globalScale);

      // Static dashed border
      // ctx.save();
      // ctx.strokeStyle = "rgba(68, 64, 60, 0.6)";
      // ctx.lineWidth = Math.max(1, 1.2 / globalScale);
      // ctx.setLineDash([
      //   Math.max(1, 5 / globalScale),
      //   Math.max(1, 4 / globalScale),
      // ]);
      // ctx.beginPath();
      // ctx.moveTo(-halfW + r, -halfH);
      // ctx.lineTo(halfW - r, -halfH);
      // ctx.quadraticCurveTo(halfW, -halfH, halfW, -halfH + r);
      // ctx.lineTo(halfW, halfH - r);
      // ctx.quadraticCurveTo(halfW, halfH, halfW - r, halfH);
      // ctx.lineTo(-halfW + r, halfH);
      // ctx.quadraticCurveTo(-halfW, halfH, -halfW, halfH - r);
      // ctx.lineTo(-halfW, -halfH + r);
      // ctx.quadraticCurveTo(-halfW, -halfH, -halfW + r, -halfH);
      // ctx.closePath();
      // ctx.stroke();
      // ctx.restore();
    },
    [dims.w, dims.h],
  );

  const onEngineTick = useCallback(() => {
    const limitX = dims.w / 2 - MARGIN;
    const limitY = dims.h / 2 - MARGIN;
    data.nodes.forEach((node: any) => {
      if (node.type !== "patient") {
        node.x = Math.max(-limitX, Math.min(limitX, node.x || 0));
        node.y = Math.max(-limitY, Math.min(limitY, node.y || 0));
      }
    });
  }, [data, dims.w, dims.h]);

  const nodeCanvasObjectMock = useCallback(
    (node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const selectedId = selectedRef.current;
      const s = 1 / globalScale;
      const halfW = dims.w / (2 * globalScale);
      const textMargin = 6 * s;

      if (node.type === "symptom" && node.parentId !== selectedId) {
        return;
      }

      const t = timeRef.current;
      const x = node.x || 0;
      const y = node.y || 0;
      const isHovered = hoveredNode?.id === node.id;
      const isPatientSelected = selectedTypeRef.current === "patient";

      if (node.type === "patient") {
        const r = 10;
        const patientColor = isPatientSelected ? "#D97757" : "#3D74F6";
        const halo = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 3);
        halo.addColorStop(
          0,
          isPatientSelected ? "rgba(217,119,87,0.9)" : "rgba(61,116,246,0.9)",
        );
        halo.addColorStop(
          0.3,
          isPatientSelected
            ? "rgba(217,119,87,0.25)"
            : "rgba(61,116,246,0.25)",
        );
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(x, y, r * 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = patientColor;
        ctx.beginPath();
        ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = `bold ${10 * s}px Geist, sans-serif`;
        ctx.fillStyle = patientColor;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(node.name, x, y + r * 0.7 + 6 * s);
        return;
      }

      if (node.type === "disease") {
        const baseR = 5 + (node.confidence || 0) * 10;
        const pulse = Math.sin(t * 2.5 + x * 0.05) * 0.12 + 1;
        const outerR = baseR * pulse * (isHovered ? 1.2 : 1);

        ctx.save();
        ctx.strokeStyle = node.color;
        ctx.lineWidth = 0.6 * s;
        ctx.globalAlpha = 0.3;
        const dc = 5;
        for (let i = 0; i < dc; i++) {
          const angle = (i / dc) * Math.PI * 2 + (x * 0.017 + y * 0.013);
          const len = baseR * (2.2 + Math.sin(t + i) * 0.3);
          const cpLen = len * 0.5;
          const cpAngle = angle + Math.sin(t * 0.7 + i * 1.3) * 0.3;
          const x2 = x + Math.cos(angle) * len;
          const y2 = y + Math.sin(angle) * len;
          const cpx = x + Math.cos(cpAngle) * cpLen;
          const cpy = y + Math.sin(cpAngle) * cpLen;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(cpx, cpy, x2, y2);
          ctx.stroke();
        }
        ctx.restore();

        ctx.globalAlpha = 0.22;
        const glow = ctx.createRadialGradient(
          x,
          y,
          baseR * 0.4,
          x,
          y,
          baseR * 2.2,
        );
        glow.addColorStop(0, node.color);
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, baseR * 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = node.color;
        ctx.lineWidth = 1 * s;
        ctx.beginPath();
        ctx.arc(x, y, outerR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = 0.12;
        ctx.lineWidth = 0.6 * s;
        ctx.beginPath();
        ctx.arc(x, y, outerR * 1.2, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.fillStyle = node.color;
        ctx.beginPath();
        ctx.arc(x, y, baseR * 0.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.beginPath();
        ctx.arc(
          x - baseR * 0.18,
          y - baseR * 0.18,
          baseR * 0.2,
          0,
          Math.PI * 2,
        );
        ctx.fill();

        ctx.font = `600 ${9 * s}px Geist, sans-serif`;
        ctx.fillStyle = "#383A42";

        // Keep labels visible near canvas edges
        const textWidth = ctx.measureText(node.name).width * s;
        let textX = x;
        if (x - textWidth / 2 < -halfW + textMargin) {
          ctx.textAlign = "left";
          textX = -halfW + textMargin;
        } else if (x + textWidth / 2 > halfW - textMargin) {
          ctx.textAlign = "right";
          textX = halfW - textMargin;
        } else {
          ctx.textAlign = "center";
        }
        ctx.textBaseline = "top";
        ctx.fillText(node.name, textX, y + baseR + 7 * s);
        return;
      }

      if (node.type === "symptom") {
        const size = 3;
        ctx.fillStyle = node.color;
        ctx.globalAlpha = 0.95;
        if (node.present === true) {
          ctx.beginPath();
          ctx.moveTo(x, y - size);
          ctx.lineTo(x + size, y);
          ctx.lineTo(x, y + size);
          ctx.lineTo(x - size, y);
          ctx.closePath();
          ctx.fill();
        } else if (node.present === false) {
          ctx.beginPath();
          ctx.moveTo(x, y + size);
          ctx.lineTo(x + size * 0.9, y - size * 0.6);
          ctx.lineTo(x - size * 0.9, y - size * 0.6);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(x, y, size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 0.1;
        const glow = ctx.createRadialGradient(
          x,
          y,
          size * 0.3,
          x,
          y,
          size * 2.5,
        );
        glow.addColorStop(0, node.color);
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, size * 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.font = `${7 * s}px Geist, sans-serif`;
        ctx.fillStyle = "#636674";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(node.name, x, y + size + 5 * s);
        return;
      }
    },
    [hoveredNode, dims.w],
  );

  const nodeCanvasObjectReal = useCallback(
    (node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const selectedId = selectedRef.current;
      const t = timeRef.current;
      const x = node.x || 0;
      const y = node.y || 0;
      const isHovered = hoveredNodeRef.current?.id === node.id;
      const s = 1 / globalScale;
      const halfW = dims.w / (2 * globalScale);
      const textMargin = 6 * s;

      const isPatientSelected = selectedTypeRef.current === "patient";

      if (node.type === "patient") {
        const r = 10;
        const patientColor = isPatientSelected ? "#D97757" : "#3D74F6";
        const halo = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 3);
        halo.addColorStop(
          0,
          isPatientSelected ? "rgba(217,119,87,0.9)" : "rgba(61,116,246,0.9)",
        );
        halo.addColorStop(
          0.3,
          isPatientSelected
            ? "rgba(217,119,87,0.25)"
            : "rgba(61,116,246,0.25)",
        );
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(x, y, r * 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = patientColor;
        ctx.beginPath();
        ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = `bold ${10 * s}px Geist, sans-serif`;
        ctx.fillStyle = patientColor;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(node.name, x, y + r * 0.7 + 6 * s);
        return;
      }

      if (node.type === "disease") {
        const rank = node.rank || 5;
        const baseR = 16 - (rank - 1) * 2; // 16, 14, 12, 10, 8
        const pulse = Math.sin(t * 2.5 + x * 0.05) * 0.12 + 1;
        const outerR = baseR * pulse * (isHovered ? 1.2 : 1);
        const color = selectedId === node.id ? "#D97757" : (node.color || "#636674");

        // DB-B present indicator — orange ring for conformal-validated diseases
        if (node.db_b_present && selectedId !== node.id) {
          ctx.globalAlpha = 0.5;
          ctx.strokeStyle = "#D97757";
          ctx.lineWidth = 1.5 * s;
          ctx.beginPath();
          ctx.arc(x, y, outerR + 3, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.globalAlpha = 0.22;
        const glow = ctx.createRadialGradient(
          x,
          y,
          baseR * 0.4,
          x,
          y,
          baseR * 2.2,
        );
        glow.addColorStop(0, color);
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, baseR * 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1 * s;
        ctx.beginPath();
        ctx.arc(x, y, outerR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = 0.12;
        ctx.lineWidth = 0.6 * s;
        ctx.beginPath();
        ctx.arc(x, y, outerR * 1.2, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, baseR * 0.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.beginPath();
        ctx.arc(
          x - baseR * 0.18,
          y - baseR * 0.18,
          baseR * 0.2,
          0,
          Math.PI * 2,
        );
        ctx.fill();

        ctx.font = `600 ${9 * s}px Geist, sans-serif`;
        ctx.fillStyle = "#383A42";

        // Keep labels visible near canvas edges
        const textWidth = ctx.measureText(node.name).width * s;
        let textX = x;
        if (x - textWidth / 2 < -halfW + textMargin) {
          ctx.textAlign = "left";
          textX = -halfW + textMargin;
        } else if (x + textWidth / 2 > halfW - textMargin) {
          ctx.textAlign = "right";
          textX = halfW - textMargin;
        } else {
          ctx.textAlign = "center";
        }
        ctx.textBaseline = "top";
        ctx.fillText(node.name, textX, y + baseR + 7 * s);
        return;
      }

      if (node.type === "symptom") {
        const isSelectedParent = selectedRef.current === node.parentId;
        const size = isSelectedParent ? 3.5 : 2;
        ctx.globalAlpha = isSelectedParent ? 0.95 : 0.5;
        ctx.fillStyle = node.present === false ? "#f87171" : "#4ade80";

        if (node.present === false) {
          // triangle for denied
          ctx.beginPath();
          ctx.moveTo(x, y + size);
          ctx.lineTo(x + size * 0.9, y - size * 0.6);
          ctx.lineTo(x - size * 0.9, y - size * 0.6);
          ctx.closePath();
          ctx.fill();
        } else {
          // diamond for confirmed
          ctx.beginPath();
          ctx.moveTo(x, y - size);
          ctx.lineTo(x + size, y);
          ctx.lineTo(x, y + size);
          ctx.lineTo(x - size, y);
          ctx.closePath();
          ctx.fill();
        }

        ctx.globalAlpha = 1;
        return;
      }
    },
    [dims.w],
  );

  const linkCanvasObjectMock = useCallback(
    (link: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const selectedId = selectedRef.current;
      const s = link.source;
      const e = link.target;
      if (!s || !e) return;

      if (e.type === "symptom" && e.parentId !== selectedId) return;
      if (s.type === "symptom" && s.parentId !== selectedId) return;
      const sx = s.x || 0;
      const sy = s.y || 0;
      const ex = e.x || 0;
      const ey = e.y || 0;
      const scale = 1 / globalScale;
      const color = link.color || "#9DA0A8";

      const grad = ctx.createLinearGradient(sx, sy, ex, ey);
      grad.addColorStop(0, color + "aa");
      grad.addColorStop(1, color + "44");

      ctx.strokeStyle = grad;
      ctx.lineWidth = (link.value || 1) * 0.6 * scale;
      ctx.lineCap = "round";
      ctx.globalAlpha = 0.5;
      ctx.shadowColor = color;
      ctx.shadowBlur = 4 * scale;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    },
    [],
  );

  const linkCanvasObjectReal = useCallback(
    (link: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const s = link.source;
      const e = link.target;
      if (!s || !e) return;

      const sx = s.x || 0;
      const sy = s.y || 0;
      const ex = e.x || 0;
      const ey = e.y || 0;
      const scale = 1 / globalScale;

      if (e.type === "symptom" || s.type === "symptom") {
        // Thin subtle line for disease↔symptom links
        ctx.strokeStyle = "#9DA0A855";
        ctx.lineWidth = 0.5 * scale;
        ctx.lineCap = "round";
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.globalAlpha = 1;
        return;
      }

      const color = "#D97757";

      const grad = ctx.createLinearGradient(sx, sy, ex, ey);
      grad.addColorStop(0, color + "aa");
      grad.addColorStop(1, color + "44");

      ctx.strokeStyle = grad;
      ctx.lineWidth = (link.value || 1) * 0.6 * scale;
      ctx.lineCap = "round";
      ctx.globalAlpha = 0.5;
      ctx.shadowColor = color;
      ctx.shadowBlur = 4 * scale;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    },
    [],
  );

  const nodePointerAreaPaintMock = useCallback(
    (node: any, color: string, ctx: CanvasRenderingContext2D) => {
      const selectedId = selectedRef.current;
      if (node.type === "symptom" && node.parentId !== selectedId) return;
      const r = (node.val || 3) * 1.5;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(node.x || 0, node.y || 0, r, 0, Math.PI * 2);
      ctx.fill();
    },
    [],
  );

  const nodePointerAreaPaintReal = useCallback(
    (node: any, color: string, ctx: CanvasRenderingContext2D) => {
      if (node.type === "symptom") {
        const isSelectedParent = selectedRef.current === node.parentId;
        if (!isSelectedParent) {
          // tiny hit area for hidden symptoms so they don't block clicks
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(node.x || 0, node.y || 0, 2, 0, Math.PI * 2);
          ctx.fill();
          return;
        }
        const r = 5;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(node.x || 0, node.y || 0, r, 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      // disease nodes — match visual size + small padding
      const rank = node.rank || 5;
      const r = (16 - (rank - 1) * 2) + 4;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(node.x || 0, node.y || 0, r, 0, Math.PI * 2);
      ctx.fill();
    },
    [],
  );

  // ── Resolve active item for detail panel ─────────────────────────────────
  const activeDiseaseMock = useMemo(() => {
    const id = selectedDiseaseId || hoveredNode?.id;
    if (!id) return null;
    return DISEASES.find((d) => d.id === id) || null;
  }, [selectedDiseaseId, hoveredNode]);

  const activeDiseaseReal = useMemo(() => {
    const id = selectedDiseaseId || hoveredNode?.id;
    if (!id) return null;
    if (displayGraphData) {
      return displayGraphData.scoredDiseases.find((d) => d.name === id) || null;
    }
    return null;
  }, [selectedDiseaseId, hoveredNode, displayGraphData]);

  const activeDisease = IS_MOCK ? activeDiseaseMock : activeDiseaseReal;

  // Compute unique symptoms for the active disease (symptoms no other top candidate has)
  const uniqueSymptoms = useMemo(() => {
    if (!activeDisease || IS_MOCK) return [];
    const allDiseases = displayGraphData?.scoredDiseases || [];
    const activeName = (activeDisease as any).name;
    const activeMatchSet = new Set<string>(
      (activeDisease as any).matching_symptoms || [],
    );
    const otherMatchSets = allDiseases
      .filter((d) => d.name !== activeName)
      .map((d) => new Set<string>(d.matching_symptoms || []));
    return Array.from(activeMatchSet).filter((sym) =>
      otherMatchSets.every((set) => !set.has(sym)),
    );
  }, [activeDisease, displayGraphData, IS_MOCK]);

  const headerLabel = activeDisease
    ? IS_MOCK
      ? activeDisease.name
      : activeDisease.name
    : displayGraphData
      ? "Patient"
      : "Graph View";

  const turnText =
    displayGraphData && !IS_MOCK ? `Turn ${displayGraphData.turn} of 6` : null;
  const displayMode = displayGraphData?.mode;

  const patientProfile = displayGraphData?.patientProfile;
  const hasData =
    displayGraphData && displayGraphData.scoredDiseases.length > 0;

  return (
    <div className="flex flex-col h-full">
      {/* End-state banner — always shows session-final mode */}
      {!IS_MOCK && graphData?.mode === "diagnosis" && (
        <div className="shrink-0 mb-2 px-2 py-1 rounded bg-emerald-100/60 border border-emerald-200/40 flex items-center gap-1.5">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-600" />
          <span className="text-[10px] text-emerald-800 font-medium">
            Diagnosis Confirmed
          </span>
        </div>
      )}
      {!IS_MOCK && graphData?.mode === "referral" && (
        <div className="shrink-0 mb-2 px-2 py-1 rounded bg-amber-100/60 border border-amber-200/40 flex items-center gap-1.5">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-600" />
          <span className="text-[10px] text-amber-800 font-medium">
            Referral Recommended
          </span>
        </div>
      )}

      {/* Turn header with prev/next navigation — only in real mode */}
      {!IS_MOCK && (
        <div className="shrink-0 mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1">
            {hasHistory && (
              <button
                onClick={goToPreviousTurn}
                disabled={selectedTurnIndex === 0}
                className={cls(
                  "text-[11px] px-1 py-0.5 rounded transition-colors leading-none",
                  selectedTurnIndex === 0
                    ? "text-foreground cursor-not-allowed"
                    : "text-muted-foreground hover:text-foreground",
                )}
                aria-label="Previous turn"
                title="Previous turn"
              >
                ‹
              </button>
            )}
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
              {turnText || "Turn — of 6"}
            </span>
            {hasHistory && (
              <button
                onClick={goToNextTurn}
                disabled={selectedTurnIndex === -1}
                className={cls(
                  "text-[11px] px-1 py-0.5 rounded transition-colors leading-none",
                  selectedTurnIndex === -1
                    ? "text-foreground cursor-not-allowed"
                    : "text-muted-foreground hover:text-foreground",
                )}
                aria-label="Next turn"
                title="Next turn"
              >
                ›
              </button>
            )}
          </div>
          <span className="text-[10px] text-muted-foreground font-medium truncate whitespace-nowrap max-w-[60%]">
            {headerLabel}
          </span>
        </div>
      )}

      {/* Graph */}
      <div className="relative flex-1 min-h-0 overflow-hidden flex items-center justify-center">
        {/* Fixed dotted background - centered and oversized so resizing never hits edges */}
        <div
          className="absolute pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(circle, #9DA0A8 1px, transparent 1px)",
            backgroundSize: "24px 24px",
            backgroundPosition: "center center",
            width: "200vw",
            height: "200vh",
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
            zIndex: 0,
          }}
        />

        <div
          ref={wrapRef}
          className="relative z-10 w-full h-full rounded-lg border border-border overflow-hidden [&_canvas]:rounded-lg"
        >
          {dims.w > 0 && (
            <ForceGraph2D
              ref={graphRef}
              width={dims.w}
              height={dims.h}
              graphData={data}
              backgroundColor="rgba(0,0,0,0)"
              nodeCanvasObject={
                IS_MOCK ? nodeCanvasObjectMock : nodeCanvasObjectReal
              }
              nodeCanvasObjectMode={() => "replace"}
              linkCanvasObject={
                IS_MOCK ? linkCanvasObjectMock : linkCanvasObjectReal
              }
              linkCanvasObjectMode={() => "replace"}
              linkDirectionalParticles={(link: any) => {
                const target = link.target;
                if (IS_MOCK) {
                  if (
                    target?.type === "symptom" &&
                    target?.parentId !== selectedRef.current
                  )
                    return 0;
                } else {
                  if (target?.type === "symptom") return 0;
                }
                return 1;
              }}
              linkDirectionalParticleSpeed={0.007}
              linkDirectionalParticleWidth={1.4}
              linkDirectionalParticleColor={
                IS_MOCK
                  ? (link: any) => link.color || "#BDBFC6"
                  : () => "#D97757"
              }
              onNodeClick={handleNodeClick}
              onNodeHover={handleNodeHover}
              nodePointerAreaPaint={
                IS_MOCK ? nodePointerAreaPaintMock : nodePointerAreaPaintReal
              }
              onRenderFramePre={onRenderFramePre}
              onEngineTick={onEngineTick}
              warmupTicks={100}
              cooldownTicks={50}
              d3AlphaDecay={0.02}
              d3VelocityDecay={0.25}
              enableZoomInteraction={false}
              enablePanInteraction={false}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              {...({ enableZoomPanInteraction: false } as any)}
              enableNodeDrag={true}
            />
          )}
        </div>
      </div>

      {/* Detail panel */}
      <div
        className={
          IS_MOCK
            ? "flex-1 min-h-0 mt-3 overflow-y-auto pt-3"
            : "flex-1 min-h-0 mt-3 overflow-y-auto overflow-x-hidden pt-3"
        }
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {IS_MOCK ? (
          /* ── MOCK detail panel ── */
          activeDisease ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3
                  className="text-sm font-semibold truncate whitespace-nowrap overflow-hidden pr-2 max-w-[80%]"
                  style={{ color: (activeDisease as any).color }}
                  title={(activeDisease as any).name}
                >
                  {(activeDisease as any).name}
                </h3>
                <span className="text-xs font-mono text-emerald-600 shrink-0">
                  {Math.round((activeDisease as any).confidence * 100)}%
                </span>
              </div>

              <div className="text-[10px] text-muted-foreground uppercase tracking-wider">
                {(activeDisease as any).category}
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                {(activeDisease as any).description}
              </p>

              <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${(activeDisease as any).confidence * 100}%`,
                    backgroundColor: (activeDisease as any).color,
                  }}
                />
              </div>

              <div className="pt-1">
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">
                  Symptoms
                </div>
                <div className="space-y-1.5">
                  {(activeDisease as any).symptoms.map((s: any) => (
                    <div key={s.id} className="flex items-center gap-2 text-xs">
                      <span
                        className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
                        style={{
                          backgroundColor:
                            s.present === true
                              ? "#4ade80"
                              : s.present === false
                                ? "#f87171"
                                : "#a8a29e",
                        }}
                      />
                      <span
                        className={
                          s.present === false
                            ? "text-muted-foreground line-through"
                            : "text-muted-foreground"
                        }
                      >
                        {s.name}
                      </span>
                      <span className="text-[10px] text-muted-foreground ml-auto">
                        {s.present === true
                          ? "Confirmed"
                          : s.present === false
                            ? "Denied"
                            : "?"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-muted-foreground" />
                <h3 className="text-sm font-semibold text-foreground">
                  Patient Profile
                </h3>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                {MOCK_PATIENT.summary}
              </p>

              <div className="space-y-2">
                <div>
                  <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5">
                    Confirmed Symptoms
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {MOCK_PATIENT.confirmed.map((s) => (
                      <span
                        key={s}
                        className="inline-flex items-center rounded-full bg-emerald-100/60 border border-emerald-200/40 px-2 py-0.5 text-[10px] text-emerald-800"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5">
                    Denied Symptoms
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {MOCK_PATIENT.denied.map((s) => (
                      <span
                        key={s}
                        className="inline-flex items-center rounded-full bg-red-100/40 border border-red-200/30 px-2 py-0.5 text-[10px] text-red-700 line-through"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="rounded-lg bg-card/60 border border-border p-2">
                  <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">
                    Candidates
                  </div>
                  <div className="space-y-0.5">
                    {MOCK_PATIENT.candidates.map((c) => (
                      <div key={c} className="text-[11px] text-muted-foreground">
                        {c}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-lg bg-card/60 border border-border p-2">
                  <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">
                    Ruled Out
                  </div>
                  <div className="space-y-0.5">
                    {MOCK_PATIENT.ruledOut.map((r) => (
                      <div key={r} className="text-[11px] text-muted-foreground">
                        {r}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )
        ) : /* ── REAL detail panel ── */
        activeDisease ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3
                className="text-sm font-semibold truncate whitespace-nowrap overflow-hidden pr-2 max-w-[80%]"
                style={{ color: "#D97757" }}
                title={(activeDisease as any).name}
              >
                {(activeDisease as any).name}
              </h3>
              <span className="text-xs font-mono text-emerald-600 shrink-0">
                {Math.round((activeDisease as any).score * 100)}%
              </span>
            </div>

            {(activeDisease as any).db_b_present && (
              <div className="inline-flex items-center rounded-full bg-orange-100/40 border border-orange-200/40 px-2 py-0.5 text-[10px] text-orange-800">
                High-confidence match
              </div>
            )}

            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
              {(activeDisease as any).evidence_summary}
            </p>

            <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${(activeDisease as any).score * 100}%`,
                  backgroundColor: "#D97757",
                }}
              />
            </div>

            {(activeDisease as any).denied_symptoms?.length > 0 && (
              <div className="pt-1">
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">
                  Denied for this disease
                </div>
                <div className="space-y-1.5">
                  {(activeDisease as any).denied_symptoms.map(
                    (s: string, i: number) => (
                      <div key={i} className="flex items-center gap-2 text-xs">
                        <span className="inline-block w-1.5 h-1.5 rounded-full shrink-0 bg-destructive" />
                        <span className="text-muted-foreground line-through">{s}</span>
                      </div>
                    ),
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-muted-foreground" />
              <h3 className="text-sm font-semibold text-foreground">
                Patient Profile
              </h3>
            </div>

            {hasData && (
              <div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5">
                  Top Candidates
                </div>
                <div className="space-y-2">
                  {displayGraphData!.scoredDiseases
                    .slice(0, 5)
                    .map((d, i) => (
                      <div key={i}>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-muted-foreground truncate whitespace-nowrap overflow-hidden max-w-[75%]">
                            <span className="text-muted-foreground font-mono mr-1.5">
                              {i + 1}.
                            </span>
                            {d.name}
                          </span>
                          <span className="text-muted-foreground shrink-0">
                            {Math.round(d.score * 100)}%
                          </span>
                        </div>
                        <div className="h-1 w-full rounded-full bg-secondary overflow-hidden mt-0.5">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${d.score * 100}%`,
                              backgroundColor:
                                i === 0 ? "#D97757" : "#9DA0A8",
                            }}
                          />
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            <p className="text-xs text-muted-foreground leading-relaxed">
              {(() => {
                const text = patientProfile?.summary || REAL_FALLBACK.summary;
                const words = text.split(/\s+/);
                if (words.length <= 150) return text;
                return words.slice(0, 150).join(" ") + "...";
              })()}
            </p>

            {patientProfile?.confirmed_propositional_symptoms &&
              patientProfile.confirmed_propositional_symptoms.length > 0 && (
                <div>
                  <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5">
                    Confirmed Symptoms
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {patientProfile.confirmed_propositional_symptoms.map(
                      (s: string, i: number) => (
                        <span
                          key={i}
                          className="inline-flex items-center rounded-full bg-emerald-100/40 border border-emerald-200/30 px-2 py-0.5 text-[10px] text-emerald-800"
                        >
                          {s}
                        </span>
                      ),
                    )}
                  </div>
                </div>
              )}

            {hasData && (
              <>
                {/* Uncertainty score */}
                {displayGraphData && (
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
                      Uncertainty
                    </span>
                    <span
                      className={cls(
                        "text-[10px] font-mono px-1.5 py-0.5 rounded",
                        displayGraphData.uncertainty < 0.3
                          ? "bg-emerald-100/40 text-emerald-800"
                          : displayGraphData.uncertainty < 0.6
                            ? "bg-amber-100/40 text-amber-800"
                            : "bg-red-100/40 text-red-700",
                      )}
                      title="Uncertainty: 0 = certain, 1 = completely uncertain"
                    >
                      {displayGraphData.uncertainty.toFixed(2)}
                    </span>
                  </div>
                )}

                {patientProfile?.denied_propositional_symptoms &&
                  patientProfile.denied_propositional_symptoms.length > 0 && (
                    <div>
                      <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5">
                        Denied Symptoms
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {patientProfile.denied_propositional_symptoms.map(
                          (s: string, i: number) => (
                            <span
                              key={i}
                              className="inline-flex items-center rounded-full bg-red-100/40 border border-red-200/30 px-2 py-0.5 text-[10px] text-red-700 line-through"
                            >
                              {s}
                            </span>
                          ),
                        )}
                      </div>
                    </div>
                  )}

                {patientProfile?.ruled_out_diseases &&
                  patientProfile.ruled_out_diseases.length > 0 && (
                    <div>
                      <button
                        onClick={() => setShowRuledOut((v) => !v)}
                        className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5 hover:text-foreground transition-colors"
                      >
                        Ruled Out {showRuledOut ? "▾" : "▸"}
                      </button>
                      {showRuledOut && (
                        <div className="space-y-0.5">
                          {patientProfile.ruled_out_diseases.map(
                            (r: string, i: number) => (
                              <div
                                key={i}
                                className="text-[11px] text-muted-foreground"
                              >
                                {r}
                              </div>
                            ),
                          )}
                        </div>
                      )}
                    </div>
                  )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
