"use client";

import React, {
  useRef,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, Info, Plus, Minus } from "lucide-react";
import { buildForceGraphNodes } from "../../lib/disease-graph-data";

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), {
  ssr: false,
});

// Boundary dimensions (in graph coordinate space; center is at 0,0)
const BOX_W = 600;
const BOX_H = 400;
const MARGIN = 28;

export default function Test6Page() {
  const containerRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<any>(null);
  const [selectedDiseaseId, setSelectedDiseaseId] = useState<string | null>(
    null,
  );
  const [hoveredNode, setHoveredNode] = useState<any>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [zoomLevel, setZoomLevel] = useState(1);
  const timeRef = useRef<number>(0);
  const animRef = useRef<number>(0);

  // Build graph data; fix patient at center
  const data = useMemo(() => {
    const d = buildForceGraphNodes(selectedDiseaseId);
    const patient = d.nodes.find((n: any) => n.type === "patient");
    if (patient) {
      patient.fx = 0;
      patient.fy = 0;
    }
    return d;
  }, [selectedDiseaseId]);

  useEffect(() => {
    const updateDims = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setDimensions({ width: rect.width, height: rect.height });
      }
    };
    updateDims();
    window.addEventListener("resize", updateDims);
    return () => window.removeEventListener("resize", updateDims);
  }, []);

  // Gentle time loop for pulsing animations
  useEffect(() => {
    const loop = (now: number) => {
      timeRef.current = now / 1000;
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  // Initialize view: center on patient, zoom = 1
  useEffect(() => {
    if (!graphRef.current) return;
    const init = setTimeout(() => {
      graphRef.current.centerAt(0, 0, 0);
      graphRef.current.zoom(1, 0);
      setZoomLevel(1);
    }, 100);
    return () => clearTimeout(init);
  }, [dimensions.width, dimensions.height]);

  // Custom wheel zoom (library zoom is fully disabled)
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    if (!graphRef.current) return;
    const current = graphRef.current.zoom();
    const delta = e.deltaY < 0 ? 1.15 : 0.87;
    const next = Math.max(0.4, Math.min(3, current * delta));
    graphRef.current.zoom(next, 0);
    setZoomLevel(next);
  }, []);

  const zoomIn = useCallback(() => {
    if (!graphRef.current) return;
    const next = Math.min(3, graphRef.current.zoom() * 1.25);
    graphRef.current.zoom(next, 200);
    setZoomLevel(next);
  }, []);

  const zoomOut = useCallback(() => {
    if (!graphRef.current) return;
    const next = Math.max(0.4, graphRef.current.zoom() / 1.25);
    graphRef.current.zoom(next, 200);
    setZoomLevel(next);
  }, []);

  const resetView = useCallback(() => {
    if (!graphRef.current) return;
    graphRef.current.centerAt(0, 0, 300);
    graphRef.current.zoom(1, 300);
    setZoomLevel(1);
  }, []);

  const handleNodeClick = useCallback((node: any) => {
    if (node.type === "disease") {
      setSelectedDiseaseId((prev) => (prev === node.id ? null : node.id));
    }
  }, []);

  const handleNodeHover = useCallback((node: any) => {
    setHoveredNode(node || null);
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    setMousePos({ x: e.clientX, y: e.clientY });
  }, []);

  /* ------------------------------------------------------------------ */
  /*  Background + boundary (drawn before graph each frame)               */
  /* ------------------------------------------------------------------ */
  const onRenderFramePre = useCallback(
    (ctx: CanvasRenderingContext2D, globalScale: number) => {
      const t = timeRef.current;
      const halfW = BOX_W / 2;
      const halfH = BOX_H / 2;

      // Dot grid inside boundary
      ctx.fillStyle = "#44403c";
      const step = 24;
      const offsetX = ((-halfW % step) + step) % step;
      const offsetY = ((-halfH % step) + step) % step;

      for (let x = -halfW + offsetX; x <= halfW; x += step) {
        for (let y = -halfH + offsetY; y <= halfH; y += step) {
          ctx.beginPath();
          ctx.arc(x, y, 1 / globalScale, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Boundary box (rounded rect, dashed, faint pulse)
      ctx.save();
      const pulse = Math.sin(t * 1.5) * 0.15 + 0.85;
      ctx.strokeStyle = `rgba(68, 64, 60, ${pulse})`;
      ctx.lineWidth = 1.5 / globalScale;
      ctx.setLineDash([6 / globalScale, 4 / globalScale]);
      ctx.lineDashOffset = (-t * 8) % 20; // gentle marching-ants
      const r = 16 / globalScale;

      ctx.beginPath();
      ctx.moveTo(-halfW + r, -halfH);
      ctx.lineTo(halfW - r, -halfH);
      ctx.quadraticCurveTo(halfW, -halfH, halfW, -halfH + r);
      ctx.lineTo(halfW, halfH - r);
      ctx.quadraticCurveTo(halfW, halfH, halfW - r, halfH);
      ctx.lineTo(-halfW + r, halfH);
      ctx.quadraticCurveTo(-halfW, halfH, -halfW, halfH - r);
      ctx.lineTo(-halfW, -halfH + r);
      ctx.quadraticCurveTo(-halfW, -halfH, -halfW + r, -halfH);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    },
    [],
  );

  /* ------------------------------------------------------------------ */
  /*  Node clamping (after every force-sim tick)                         */
  /* ------------------------------------------------------------------ */
  const onEngineTick = useCallback(() => {
    const halfW = BOX_W / 2 - MARGIN;
    const halfH = BOX_H / 2 - MARGIN;
    data.nodes.forEach((node: any) => {
      if (node.type !== "patient") {
        node.x = Math.max(-halfW, Math.min(halfW, node.x || 0));
        node.y = Math.max(-halfH, Math.min(halfH, node.y || 0));
      }
    });
  }, [data]);

  /* ------------------------------------------------------------------ */
  /*  Custom node renderer (neurons with dendrites + test_5 shine)       */
  /* ------------------------------------------------------------------ */
  const nodeCanvasObject = useCallback(
    (node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const t = timeRef.current;
      const x = node.x || 0;
      const y = node.y || 0;
      const isHovered = hoveredNode?.id === node.id;
      const scale = 1 / globalScale;

      if (node.type === "patient") {
        const r = (node.val || 6) * 1.2;

        // Halo
        const halo = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 3);
        halo.addColorStop(0, "rgba(255, 255, 255, 0.9)");
        halo.addColorStop(0.3, "rgba(255, 255, 255, 0.25)");
        halo.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(x, y, r * 3, 0, Math.PI * 2);
        ctx.fill();

        // Core
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
        ctx.fill();

        // Label
        ctx.font = `bold ${12 * scale}px Geist, sans-serif`;
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(node.name, x, y + r * 0.7 + 8 * scale);
        return;
      }

      if (node.type === "disease") {
        const baseR = (node.val || 5) * 1.1;
        const pulse = Math.sin(t * 2.5 + x * 0.05) * 0.12 + 1;
        const outerR = baseR * pulse * (isHovered ? 1.25 : 1);

        // Dendrites (organic bezier rays)
        ctx.save();
        ctx.strokeStyle = node.color;
        ctx.lineWidth = 0.8 * scale;
        ctx.globalAlpha = 0.35;
        const dendriteCount = 6;
        for (let i = 0; i < dendriteCount; i++) {
          const angle =
            (i / dendriteCount) * Math.PI * 2 + (x * 0.017 + y * 0.013);
          const len = baseR * (2 + Math.sin(t + i) * 0.3);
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

        // Glow under soma
        ctx.globalAlpha = 0.25;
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

        // Outer pulsing ring 1
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = node.color;
        ctx.lineWidth = 1.2 * scale;
        ctx.beginPath();
        ctx.arc(x, y, outerR, 0, Math.PI * 2);
        ctx.stroke();

        // Outer pulsing ring 2
        ctx.globalAlpha = 0.15;
        ctx.lineWidth = 0.8 * scale;
        ctx.beginPath();
        ctx.arc(x, y, outerR * 1.25, 0, Math.PI * 2);
        ctx.stroke();

        // Inner solid core
        ctx.globalAlpha = 1;
        ctx.fillStyle = node.color;
        ctx.beginPath();
        ctx.arc(x, y, baseR * 0.65, 0, Math.PI * 2);
        ctx.fill();

        // White highlight
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.beginPath();
        ctx.arc(
          x - baseR * 0.18,
          y - baseR * 0.18,
          baseR * 0.22,
          0,
          Math.PI * 2,
        );
        ctx.fill();

        // Label
        ctx.font = `600 ${11 * scale}px Geist, sans-serif`;
        ctx.fillStyle = "#e7e5e4";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(node.name, x, y + baseR + 10 * scale);
        return;
      }

      if (node.type === "symptom") {
        const size = (node.val || 2) * 1.3;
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

        // Subtle glow
        ctx.globalAlpha = 0.12;
        const glow = ctx.createRadialGradient(
          x,
          y,
          size * 0.3,
          x,
          y,
          size * 2.8,
        );
        glow.addColorStop(0, node.color);
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, size * 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Label
        ctx.font = `${9 * scale}px Geist, sans-serif`;
        ctx.fillStyle = "#d6d3d1";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(node.name, x, y + size + 7 * scale);
        return;
      }
    },
    [hoveredNode],
  );

  /* ------------------------------------------------------------------ */
  /*  Custom link renderer (test_5 gradient glow lines)                  */
  /* ------------------------------------------------------------------ */
  const linkCanvasObject = useCallback(
    (link: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const start = link.source;
      const end = link.target;
      if (!start || !end) return;
      const sx = start.x || 0;
      const sy = start.y || 0;
      const ex = end.x || 0;
      const ey = end.y || 0;
      const scale = 1 / globalScale;
      const color = link.color || "#57534e";

      const grad = ctx.createLinearGradient(sx, sy, ex, ey);
      grad.addColorStop(0, color + "aa");
      grad.addColorStop(1, color + "44");

      ctx.strokeStyle = grad;
      ctx.lineWidth = (link.value || 1) * 0.7 * scale;
      ctx.lineCap = "round";
      ctx.globalAlpha = 0.55;
      ctx.shadowColor = color;
      ctx.shadowBlur = 5 * scale;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    },
    [],
  );

  const nodePointerAreaPaint = useCallback(
    (node: any, color: string, ctx: CanvasRenderingContext2D) => {
      const r = (node.val || 3) * 1.6;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(node.x || 0, node.y || 0, r, 0, Math.PI * 2);
      ctx.fill();
    },
    [],
  );

  const tooltipLeft = Math.min(mousePos.x + 16, dimensions.width - 280);
  const tooltipTop = Math.min(mousePos.y + 16, dimensions.height - 180);

  return (
    <div className="flex flex-col h-screen bg-stone-950 text-stone-100 overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-stone-800/80 bg-stone-900/60 backdrop-blur-md z-10 shrink-0">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-stone-400 hover:text-stone-100 transition-colors"
          >
            <ArrowLeft className="size-4" />
            Back
          </Link>
          <h1 className="text-lg font-semibold tracking-tight">
            Test 6: Constrained Neuron Field
          </h1>
        </div>
        <div className="flex items-center gap-3 text-xs text-stone-400">
          <span className="hidden sm:inline">
            Scroll to zoom · Drag nodes · Click disease to expand
          </span>
          <Info className="size-3.5" />
        </div>
      </header>

      {/* Graph area */}
      <div
        ref={containerRef}
        className="relative flex-1 overflow-hidden"
        onMouseMove={handleMouseMove}
        onWheel={handleWheel}
      >
        {dimensions.width > 0 && (
          <ForceGraph2D
            ref={graphRef}
            width={dimensions.width}
            height={dimensions.height}
            graphData={data}
            backgroundColor="rgba(0,0,0,0)"
            nodeCanvasObject={nodeCanvasObject}
            nodeCanvasObjectMode={() => "replace"}
            linkCanvasObject={linkCanvasObject}
            linkCanvasObjectMode={() => "replace"}
            linkDirectionalParticles={1}
            linkDirectionalParticleSpeed={0.007}
            linkDirectionalParticleWidth={1.8}
            linkDirectionalParticleColor={(link: any) =>
              link.color || "#78716c"
            }
            onNodeClick={handleNodeClick}
            onNodeHover={handleNodeHover}
            nodePointerAreaPaint={nodePointerAreaPaint}
            onRenderFramePre={onRenderFramePre}
            onEngineTick={onEngineTick}
            warmupTicks={120}
            cooldownTicks={60}
            d3AlphaDecay={0.02}
            d3VelocityDecay={0.25}
            enableZoomInteraction={false}
            enablePanInteraction={false}
            enableNodeDrag={true}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            {...({ enableZoomPanInteraction: false } as any)}
          />
        )}

        {/* Zoom controls */}
        <div className="absolute bottom-4 right-4 flex flex-col gap-1.5">
          <button
            onClick={zoomIn}
            className="flex items-center justify-center w-9 h-9 rounded-lg border border-stone-700 bg-stone-900/90 text-stone-300 hover:bg-stone-800 hover:text-white transition-colors shadow-lg"
            title="Zoom in"
          >
            <Plus className="size-4" />
          </button>
          <button
            onClick={zoomOut}
            className="flex items-center justify-center w-9 h-9 rounded-lg border border-stone-700 bg-stone-900/90 text-stone-300 hover:bg-stone-800 hover:text-white transition-colors shadow-lg"
            title="Zoom out"
          >
            <Minus className="size-4" />
          </button>
          <button
            onClick={resetView}
            className="flex items-center justify-center w-9 h-9 rounded-lg border border-stone-700 bg-stone-900/90 text-[10px] font-medium text-stone-400 hover:bg-stone-800 hover:text-white transition-colors shadow-lg"
            title="Reset view"
          >
            1×
          </button>
        </div>

        {/* Disease tooltip card */}
        {hoveredNode && hoveredNode.type === "disease" && (
          <div
            className="absolute z-20 pointer-events-none"
            style={{ left: tooltipLeft, top: tooltipTop }}
          >
            <div className="w-64 rounded-xl border border-stone-700/80 bg-stone-900/90 backdrop-blur-md p-4 shadow-2xl shadow-black/60">
              <div className="flex items-center justify-between mb-1.5">
                <h3 className="font-semibold text-stone-100 text-sm">
                  {hoveredNode.name}
                </h3>
                <span className="text-xs font-mono text-emerald-400">
                  {Math.round((hoveredNode.confidence || 0) * 100)}%
                </span>
              </div>
              <div className="text-[11px] text-stone-500 mb-2 uppercase tracking-wider">
                {hoveredNode.category}
              </div>
              <p className="text-xs text-stone-300 leading-relaxed">
                {hoveredNode.description}
              </p>
              <div className="mt-3 h-1.5 w-full rounded-full bg-stone-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${(hoveredNode.confidence || 0) * 100}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Symptom tooltip */}
        {hoveredNode && hoveredNode.type === "symptom" && (
          <div
            className="absolute z-20 pointer-events-none"
            style={{ left: tooltipLeft, top: tooltipTop }}
          >
            <div className="rounded-lg border border-stone-700/80 bg-stone-900/90 backdrop-blur-md px-3 py-2 shadow-xl">
              <div className="text-xs font-medium text-stone-200">
                {hoveredNode.name}
              </div>
              <div className="text-[10px] text-stone-400 mt-0.5">
                {hoveredNode.present === true
                  ? "Confirmed"
                  : hoveredNode.present === false
                    ? "Denied"
                    : "Unknown"}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
