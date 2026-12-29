import React, { useMemo, useRef, useState } from "react";
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Download,
  CheckCircle2,
  Circle,
  Compass,
  AlignJustify,
  Sparkles,
  Hash,
  MoveRight,
  Palette,
  Info,
} from "lucide-react";
import {
  ChartRow,
  CROCHET_SYMBOLS,
  CrochetSymbolType,
  getSymbolDisplayAbbr,
  getSymbolDisplayName,
  ParsedCrochetChart,
} from "../utils/crochetChartParser";
import { TerminologyType } from "../types";

// High-contrast Craft Yarn Ink palette for alternating rows/rounds (accessible on #FDFBF7 cotton paper)
const ROW_INK_PALETTE = [
  "#1E293B", // Deep Ink Slate
  "#B45309", // Warm Terracotta Amber
  "#0F766E", // Craft Teal
  "#4338CA", // Indigo Yarn
];

const COMPLETED_INK = "#059669"; // Emerald for completed tracker rows
const PRINT_INK = "#111827";

interface GlyphProps {
  type: CrochetSymbolType;
  color: string;
  label?: string;
  strokeWidth?: number;
}

/**
 * Pure SVG <g> glyph for a canonical CYC crochet symbol.
 * Base anchored at (0, 0), extending upward into negative Y (standard chart coordinate frame).
 */
export const CrochetSymbolGlyph: React.FC<GlyphProps> = ({
  type,
  color,
  label,
  strokeWidth = 1.9,
}) => {
  switch (type) {
    case "ch":
      return (
        <g stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx={0} cy={-6} rx={5.2} ry={3.1} />
        </g>
      );

    case "ch_arch":
      return (
        <g stroke={color} strokeWidth={strokeWidth * 0.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx={-9} cy={-5} rx={3.6} ry={2.2} transform="rotate(-18 -9 -5)" />
          <ellipse cx={0} cy={-9.5} rx={3.8} ry={2.3} />
          <ellipse cx={9} cy={-5} rx={3.6} ry={2.2} transform="rotate(18 9 -5)" />
          {label && (
            <text
              x={0}
              y={-14.5}
              textAnchor="middle"
              fill={color}
              stroke="none"
              fontSize={7.5}
              fontWeight={700}
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              {label}
            </text>
          )}
        </g>
      );

    case "slst":
      return (
        <g>
          <circle cx={0} cy={-5} r={3.1} fill={color} />
        </g>
      );

    case "sc":
      return (
        <g stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinecap="round">
          <line x1={0} y1={-1.5} x2={0} y2={-13.5} />
          <line x1={-6} y1={-7.5} x2={6} y2={-7.5} />
        </g>
      );

    case "blo_sc":
      return (
        <g stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinecap="round">
          <path d="M -5.5,-0.5 Q 0,-4.5 5.5,-0.5" strokeWidth={strokeWidth * 0.9} />
          <line x1={0} y1={-4.5} x2={0} y2={-15.5} />
          <line x1={-5.5} y1={-10} x2={5.5} y2={-10} />
        </g>
      );

    case "hdc":
      return (
        <g stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinecap="round">
          <line x1={0} y1={0} x2={0} y2={-18} />
          <line x1={-6} y1={-18} x2={6} y2={-18} />
        </g>
      );

    case "blo_hdc":
      return (
        <g stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinecap="round">
          <path d="M -5.5,-0.5 Q 0,-4.5 5.5,-0.5" strokeWidth={strokeWidth * 0.9} />
          <line x1={0} y1={-4.5} x2={0} y2={-20} />
          <line x1={-6} y1={-20} x2={6} y2={-20} />
        </g>
      );

    case "dc":
      return (
        <g stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinecap="round">
          <line x1={0} y1={0} x2={0} y2={-25} />
          <line x1={-6} y1={-25} x2={6} y2={-25} />
          <line x1={-4.5} y1={-10.5} x2={4.5} y2={-14.5} />
        </g>
      );

    case "tr":
      return (
        <g stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinecap="round">
          <line x1={0} y1={0} x2={0} y2={-32} />
          <line x1={-6} y1={-32} x2={6} y2={-32} />
          <line x1={-4.5} y1={-11.5} x2={4.5} y2={-15.5} />
          <line x1={-4.5} y1={-18.5} x2={4.5} y2={-22.5} />
        </g>
      );

    case "dtr":
      return (
        <g stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinecap="round">
          <line x1={0} y1={0} x2={0} y2={-38} />
          <line x1={-6} y1={-38} x2={6} y2={-38} />
          <line x1={-4.5} y1={-11} x2={4.5} y2={-14.5} />
          <line x1={-4.5} y1={-18} x2={4.5} y2={-21.5} />
          <line x1={-4.5} y1={-25} x2={4.5} y2={-28.5} />
        </g>
      );

    case "inc":
      return (
        <g stroke={color} strokeWidth={strokeWidth * 0.95} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M -5.5,-13.5 L 0,-1 L 5.5,-13.5" />
          {/* Left + top */}
          <line x1={-9} y1={-10.5} x2={-2.5} y2={-10.5} />
          {/* Right + top */}
          <line x1={2.5} y1={-10.5} x2={9} y2={-10.5} />
        </g>
      );

    case "dec":
      return (
        <g stroke={color} strokeWidth={strokeWidth * 0.95} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M -5.5,-1 L 0,-14 L 5.5,-1" />
          <line x1={-5.5} y1={-14} x2={5.5} y2={-14} />
        </g>
      );

    case "dc_inc":
      return (
        <g stroke={color} strokeWidth={strokeWidth * 0.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Left fanned dc */}
          <line x1={0} y1={0} x2={-6.5} y2={-24} />
          <line x1={-10.5} y1={-24} x2={-2.5} y2={-24} />
          <line x1={-6.5} y1={-11} x2={-0.5} y2={-13.5} />
          {/* Right fanned dc */}
          <line x1={0} y1={0} x2={6.5} y2={-24} />
          <line x1={2.5} y1={-24} x2={10.5} y2={-24} />
          <line x1={0.5} y1={-11} x2={6.5} y2={-13.5} />
        </g>
      );

    case "dc2tog":
      return (
        <g stroke={color} strokeWidth={strokeWidth * 0.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M -6,0 L 0,-25 L 6,0" />
          <line x1={-5.5} y1={-25} x2={5.5} y2={-25} />
          <line x1={-6.5} y1={-10.5} x2={-0.5} y2={-13} />
          <line x1={0.5} y1={-10.5} x2={6.5} y2={-13} />
        </g>
      );

    case "shell":
      return (
        <g stroke={color} strokeWidth={strokeWidth * 0.85} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Left dc */}
          <line x1={0} y1={0} x2={-10} y2={-24} />
          <line x1={-13.5} y1={-24} x2={-6.5} y2={-24} />
          <line x1={-8.2} y1={-11} x2={-3} y2={-13.2} />
          {/* Center dc */}
          <line x1={0} y1={0} x2={0} y2={-26} />
          <line x1={-3.5} y1={-26} x2={3.5} y2={-26} />
          <line x1={-2.8} y1={-12} x2={2.8} y2={-14.5} />
          {/* Right dc */}
          <line x1={0} y1={0} x2={10} y2={-24} />
          <line x1={6.5} y1={-24} x2={13.5} y2={-24} />
          <line x1={3} y1={-11} x2={8.2} y2={-13.2} />
        </g>
      );

    case "tr_shell":
      return (
        <g stroke={color} strokeWidth={strokeWidth * 0.85} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Left tr */}
          <line x1={0} y1={0} x2={-11.5} y2={-31} />
          <line x1={-15} y1={-31} x2={-8} y2={-31} />
          <line x1={-8.2} y1={-12.5} x2={-3} y2={-14.5} />
          <line x1={-10.2} y1={-19} x2={-5} y2={-21} />
          {/* Center tr */}
          <line x1={0} y1={0} x2={0} y2={-33} />
          <line x1={-3.5} y1={-33} x2={3.5} y2={-33} />
          <line x1={-2.8} y1={-13} x2={2.8} y2={-15.5} />
          <line x1={-2.8} y1={-20} x2={2.8} y2={-22.5} />
          {/* Right tr */}
          <line x1={0} y1={0} x2={11.5} y2={-31} />
          <line x1={8} y1={-31} x2={15} y2={-31} />
          <line x1={3} y1={-12.5} x2={8.2} y2={-14.5} />
          <line x1={5} y1={-19} x2={10.2} y2={-21} />
        </g>
      );

    case "bobble":
      return (
        <g stroke={color} strokeWidth={strokeWidth * 0.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 0,0 C -9,-7 -9,-19 0,-25" />
          <line x1={0} y1={0} x2={0} y2={-25} />
          <path d="M 0,0 C 9,-7 9,-19 0,-25" />
          <line x1={-5.5} y1={-25} x2={5.5} y2={-25} />
        </g>
      );

    case "cluster":
      return (
        <g stroke={color} strokeWidth={strokeWidth * 0.85} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 0,0 L -7.5,-13 L 0,-25" />
          <line x1={0} y1={0} x2={0} y2={-25} />
          <path d="M 0,0 L 7.5,-13 L 0,-25" />
          <line x1={-6} y1={-25} x2={6} y2={-25} />
          <line x1={-6.5} y1={-11.5} x2={6.5} y2={-14.5} />
        </g>
      );

    case "fpdc":
      return (
        <g stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 0,-25 L 0,-5 C 0,0.5 6.5,0.5 6.5,-4.5" />
          <line x1={-6} y1={-25} x2={6} y2={-25} />
          <line x1={-4.5} y1={-12} x2={4.5} y2={-16} />
        </g>
      );

    case "bpdc":
      return (
        <g stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 0,-25 L 0,-5 C 0,0.5 -6.5,0.5 -6.5,-4.5" />
          <line x1={-6} y1={-25} x2={6} y2={-25} />
          <line x1={-4.5} y1={-12} x2={4.5} y2={-16} />
        </g>
      );

    case "magic_ring":
      return (
        <g stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinecap="round">
          <circle cx={0} cy={-12} r={9.5} strokeDasharray="3.5 2.5" />
          <circle cx={0} cy={-12} r={5.2} />
          <path d="M 6.5,-5.5 Q 11,-2 13,-4" />
        </g>
      );
  }
};

/**
 * Standalone reusable CYC Crochet Symbol SVG icon (for Stitch Dictionary, Legends, and Symbol Palettes).
 */
export const CrochetSymbolIcon: React.FC<{
  type: CrochetSymbolType;
  size?: number;
  color?: string;
  className?: string;
}> = ({ type, size = 28, color = "#1E293B", className = "" }) => {
  const height = CROCHET_SYMBOLS[type]?.heightUnits || 1.5;
  const viewBox =
    type === "dtr"
      ? "-18 -44 36 48"
      : type === "tr" || type === "tr_shell"
      ? "-18 -38 36 42"
      : height >= 1.9
      ? "-16 -31 32 35"
      : type === "magic_ring"
      ? "-16 -26 32 28"
      : "-14 -23 28 27";

  return (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      className={className}
      aria-label={CROCHET_SYMBOLS[type]?.nameUS || type}
    >
      <CrochetSymbolGlyph type={type} color={color} strokeWidth={2.1} />
    </svg>
  );
};

interface Props {
  chart: ParsedCrochetChart;
  terminology: TerminologyType;
  completedSteps?: string[];
  onToggleStep?: (stepId: string) => void;
  highlightedStepId?: string | null;
  layoutOverride?: "auto" | "round" | "flat";
  onChangeLayoutOverride?: (mode: "auto" | "round" | "flat") => void;
  compact?: boolean;
  printMode?: boolean;
}

export const CrochetSymbolChart: React.FC<Props> = ({
  chart,
  terminology,
  completedSteps = [],
  onToggleStep,
  highlightedStepId = null,
  layoutOverride = "auto",
  onChangeLayoutOverride,
  compact = false,
  printMode = false,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [showRowNumbers, setShowRowNumbers] = useState(true);
  const [showArrows, setShowArrows] = useState(true);
  const [colorCodeRows, setColorCodeRows] = useState(true);
  const [selectedRowIdx, setSelectedRowIdx] = useState<number | null>(null);
  const [hoveredRowIdx, setHoveredRowIdx] = useState<number | null>(null);

  // Filter out pure note-only rows from SVG geometry while keeping them inspectable
  const visualRows = useMemo(
    () => chart.rows.filter((r) => !r.isNoteOnly && r.stitches.length > 0),
    [chart.rows]
  );

  // Active row for inspector panel
  const activeRow: ChartRow | null = useMemo(() => {
    if (hoveredRowIdx !== null && visualRows[hoveredRowIdx]) return visualRows[hoveredRowIdx];
    if (selectedRowIdx !== null && visualRows[selectedRowIdx]) return visualRows[selectedRowIdx];
    if (highlightedStepId) {
      const match = visualRows.find((r) => r.stepId === highlightedStepId);
      if (match) return match;
    }
    // Default to first uncompleted row when linked to tracker, else first row
    if (onToggleStep && visualRows.length > 0) {
      const nextUncompleted = visualRows.find((r) => !completedSteps.includes(r.stepId));
      if (nextUncompleted) return nextUncompleted;
    }
    return visualRows[0] || null;
  }, [hoveredRowIdx, selectedRowIdx, highlightedStepId, visualRows, completedSteps, onToggleStep]);

  const getRowColor = (row: ChartRow, visualIndex: number): string => {
    if (printMode) return PRINT_INK;
    if (completedSteps.includes(row.stepId)) return COMPLETED_INK;
    if (!colorCodeRows) return "#1E293B";
    return ROW_INK_PALETTE[visualIndex % ROW_INK_PALETTE.length];
  };

  // Compute SVG layout geometry for Circular / Radial mode
  const radialGeometry = useMemo(() => {
    if (chart.layout !== "round" || visualRows.length === 0) return null;

    // Limit very tall amigurumi spiral charts to 12 rings max on radial view for crisp readability
    const maxRings = 12;
    const ringsToDraw = visualRows.slice(0, maxRings);

    const ringSpecs: {
      row: ChartRow;
      visualIdx: number;
      innerRadius: number;
      outerRadius: number;
      stitchScale: number;
      items: {
        x: number;
        y: number;
        angleDeg: number;
        type: CrochetSymbolType;
        label?: string;
        isCorner?: boolean;
      }[];
    }[] = [];

    let currentRadius = chart.hasMagicRing ? 28 : 22;

    ringsToDraw.forEach((row, idx) => {
      const maxHeightUnits = Math.max(
        1,
        ...row.stitches.map((s) => CROCHET_SYMBOLS[s.type]?.heightUnits || 1.2)
      );
      const totalWidthUnits = row.stitches.reduce(
        (acc, s) => acc + (CROCHET_SYMBOLS[s.type]?.widthUnits || 1),
        0
      );

      // Ensure circumference can comfortably fit all stitches without overlap
      const desiredArcPerUnit = 15.5;
      const minRadiusForCount = (totalWidthUnits * desiredArcPerUnit) / (2 * Math.PI);
      const innerR = Math.max(currentRadius, minRadiusForCount);

      const stitchPixelHeight = Math.max(18, maxHeightUnits * 14.5);
      const stitchScale = Math.min(1.05, Math.max(0.68, (2 * Math.PI * innerR) / (totalWidthUnits * 20)));

      // Distribute stitches proportionally by widthUnits starting at top (-90 deg) going counter-clockwise (standard right-handed crochet)
      const items: {
        x: number;
        y: number;
        angleDeg: number;
        type: CrochetSymbolType;
        label?: string;
        isCorner?: boolean;
      }[] = [];

      let cumulativeW = 0;
      // Offset granny squares by 45 deg so corners land cleanly at diagonals!
      const startAngleDeg = chart.hasSquareCorners ? -135 : -90;

      row.stitches.forEach((st) => {
        const w = CROCHET_SYMBOLS[st.type]?.widthUnits || 1;
        const midFraction = (cumulativeW + w / 2) / Math.max(1, totalWidthUnits);
        cumulativeW += w;

        // Counter-clockwise progression (standard right-handed crochet chart reading)
        const angleDeg = startAngleDeg - midFraction * 360;
        const angleRad = (angleDeg * Math.PI) / 180;

        // For granny corners, push radius slightly outward to give authentic square silhouette
        const squareBoost =
          chart.hasSquareCorners && st.isCorner
            ? 1.07
            : chart.hasSquareCorners
            ? 1.0 + 0.04 * Math.abs(Math.cos((angleRad + Math.PI / 4) * 2))
            : 1.0;

        const r = innerR * squareBoost;
        items.push({
          x: r * Math.cos(angleRad),
          y: r * Math.sin(angleRad),
          angleDeg: angleDeg + 90,
          type: st.type,
          label: st.label,
          isCorner: st.isCorner,
        });
      });

      const outerR = innerR + stitchPixelHeight + 10;
      ringSpecs.push({
        row,
        visualIdx: idx,
        innerRadius: innerR,
        outerRadius: outerR,
        stitchScale,
        items,
      });

      currentRadius = outerR + 6;
    });

    const maxExtent = Math.max(140, currentRadius + 46);
    return {
      ringSpecs,
      maxExtent,
      truncatedRings: visualRows.length > maxRings ? visualRows.length - maxRings : 0,
    };
  }, [chart.layout, chart.hasMagicRing, chart.hasSquareCorners, visualRows]);

  // Compute SVG layout geometry for Flat Row / Grid mode
  const flatGeometry = useMemo(() => {
    if (chart.layout !== "flat" || visualRows.length === 0) return null;

    const maxRows = 14;
    const rowsToDraw = visualRows.slice(0, maxRows);

    const maxRowWidthUnits = Math.max(
      8,
      ...rowsToDraw.map((r) =>
        r.stitches.reduce((sum, s) => sum + (CROCHET_SYMBOLS[s.type]?.widthUnits || 1), 0)
      )
    );

    const colSpacing = 28;
    const leftMargin = 74;
    const rightMargin = 82;
    const contentWidth = Math.max(320, maxRowWidthUnits * colSpacing);
    const totalWidth = leftMargin + contentWidth + rightMargin;

    // Stack rows from bottom (Row 0 / Foundation) upward!
    const rowSpecs: {
      row: ChartRow;
      visualIdx: number;
      baselineY: number;
      rowHeight: number;
      items: {
        x: number;
        y: number;
        type: CrochetSymbolType;
        label?: string;
      }[];
      turningChainX: number;
    }[] = [];

    // First compute cumulative heights from bottom up
    const heights = rowsToDraw.map((r) => {
      const maxH = Math.max(0.8, ...r.stitches.map((s) => CROCHET_SYMBOLS[s.type]?.heightUnits || 1));
      return Math.max(28, maxH * 15.5 + 14);
    });

    const totalHeight = heights.reduce((a, b) => a + b, 0) + 64;
    let currentY = totalHeight - 30;

    rowsToDraw.forEach((row, idx) => {
      const rowH = heights[idx];
      const rowWidthUnits = row.stitches.reduce(
        (sum, s) => sum + (CROCHET_SYMBOLS[s.type]?.widthUnits || 1),
        0
      );
      const unitPx = contentWidth / Math.max(1, rowWidthUnits);

      const items: {
        x: number;
        y: number;
        type: CrochetSymbolType;
        label?: string;
      }[] = [];

      let cursorW = 0;
      row.stitches.forEach((st) => {
        const w = CROCHET_SYMBOLS[st.type]?.widthUnits || 1;
        const centerFraction = cursorW + w / 2;
        cursorW += w;

        // RTL rows start on right edge and move left; LTR rows start on left edge and move right
        const x =
          row.direction === "rtl"
            ? leftMargin + contentWidth - centerFraction * unitPx
            : leftMargin + centerFraction * unitPx;

        items.push({
          x,
          y: currentY,
          type: st.type,
          label: st.label,
        });
      });

      const turningChainX = row.direction === "rtl" ? leftMargin + contentWidth + 16 : leftMargin - 16;

      rowSpecs.push({
        row,
        visualIdx: idx,
        baselineY: currentY,
        rowHeight: rowH,
        items,
        turningChainX,
      });

      currentY -= rowH;
    });

    return {
      rowSpecs,
      totalWidth,
      totalHeight,
      leftMargin,
      contentWidth,
      truncatedRows: visualRows.length > maxRows ? visualRows.length - maxRows : 0,
    };
  }, [chart.layout, visualRows]);

  // Download crisp standalone SVG file using Blob (no window.open)
  const handleDownloadSvg = () => {
    if (!svgRef.current) return;
    const clone = svgRef.current.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");

    // Inject crisp paper background rect inside downloaded SVG
    const vb = clone.getAttribute("viewBox") || "0 0 600 600";
    const [vx, vy, vw, vh] = vb.split(" ");
    const bgRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    bgRect.setAttribute("x", vx);
    bgRect.setAttribute("y", vy);
    bgRect.setAttribute("width", vw);
    bgRect.setAttribute("height", vh);
    bgRect.setAttribute("fill", "#FDFBF7");
    clone.insertBefore(bgRect, clone.firstChild);

    const serializer = new XMLSerializer();
    const svgString = `<?xml version="1.0" encoding="UTF-8"?>\n${serializer.serializeToString(clone)}`;
    const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeName = (chart.title || "crochet-symbol-chart").replace(/[^a-zA-Z0-9_-]/g, "_").toLowerCase();
    link.href = url;
    link.download = `${safeName}_symbol_chart.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Stitch breakdown summary for the active inspected row
  const activeRowBreakdown = useMemo(() => {
    if (!activeRow) return [];
    const counts = new Map<CrochetSymbolType, number>();
    if (activeRow.turningChains > 0) {
      counts.set("ch", (counts.get("ch") || 0) + activeRow.turningChains);
    }
    activeRow.stitches.forEach((st) => {
      counts.set(st.type, (counts.get(st.type) || 0) + 1);
    });
    if (activeRow.joinWithSlSt) {
      counts.set("slst", (counts.get("slst") || 0) + 1);
    }
    return Array.from(counts.entries());
  }, [activeRow]);

  if (visualRows.length === 0) {
    return (
      <div className="bg-[#FDFBF7] border border-slate-200 rounded-2xl p-8 text-center">
        <Compass className="w-8 h-8 text-slate-300 mx-auto mb-2" />
        <p className="text-sm font-semibold text-slate-700">No chartable stitch rows in this section yet</p>
        <p className="text-xs text-slate-500 mt-1">
          Assembly or finishing steps are shown as written instructions. Try selecting a stitch section or typing rows like{" "}
          <span className="font-mono text-slate-700">Rnd 1: 6 sc into MR</span>.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`${
        printMode
          ? "bg-white border border-slate-300 rounded-xl p-3"
          : "bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs"
      }`}
    >
      {/* Interactive Toolbar (hidden in printMode) */}
      {!printMode && (
        <div className="px-4 py-3 bg-slate-50/90 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-bold text-slate-900 truncate">{chart.title}</span>
            <span className="text-slate-300">·</span>
            <span className="text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap">
              {chart.layout === "round" ? "Worked in the Round" : "Worked Flat"} · {visualRows.length}{" "}
              {chart.layout === "round" ? (visualRows.length === 1 ? "rnd" : "rnds") : visualRows.length === 1 ? "row" : "rows"}
            </span>
          </div>

          <div className="flex items-center flex-wrap gap-1.5">
            {/* Layout mode segmented control */}
            {onChangeLayoutOverride && (
              <div className="inline-flex items-center bg-white border border-slate-200 rounded-lg p-0.5 text-xs">
                {(
                  [
                    { id: "auto", label: "Auto" },
                    { id: "round", label: "Round", icon: Compass },
                    { id: "flat", label: "Flat", icon: AlignJustify },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeLayoutOverride(opt.id)}
                    className={`px-2 py-1 rounded-md font-semibold transition-colors whitespace-nowrap flex items-center gap-1 ${
                      layoutOverride === opt.id
                        ? "bg-amber-600 text-white"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    {"icon" in opt && <opt.icon className="w-3 h-3" />}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Display toggles */}
            <button
              type="button"
              onClick={() => setShowRowNumbers((v) => !v)}
              className={`px-2 py-1.5 rounded-lg border text-xs font-semibold transition-colors inline-flex items-center gap-1 whitespace-nowrap ${
                showRowNumbers
                  ? "bg-amber-50 border-amber-300 text-amber-900"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
              }`}
              title="Show or hide row/round numbers"
            >
              <Hash className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Numbers</span>
            </button>

            <button
              type="button"
              onClick={() => setShowArrows((v) => !v)}
              className={`px-2 py-1.5 rounded-lg border text-xs font-semibold transition-colors inline-flex items-center gap-1 whitespace-nowrap ${
                showArrows
                  ? "bg-amber-50 border-amber-300 text-amber-900"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
              }`}
              title="Show or hide stitch reading direction arrows"
            >
              <MoveRight className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Flow</span>
            </button>

            <button
              type="button"
              onClick={() => setColorCodeRows((v) => !v)}
              className={`px-2 py-1.5 rounded-lg border text-xs font-semibold transition-colors inline-flex items-center gap-1 whitespace-nowrap ${
                colorCodeRows
                  ? "bg-amber-50 border-amber-300 text-amber-900"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
              }`}
              title="Alternate colors per row/round for easier visual tracking"
            >
              <Palette className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Color Rows</span>
            </button>

            {/* Zoom controls */}
            <div className="inline-flex items-center bg-white border border-slate-200 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
                className="p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                title="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 text-2xs font-mono font-bold text-slate-700 tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.15).toFixed(2))))}
                className="p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                title="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              {zoom !== 1 && (
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                  title="Reset zoom"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Download SVG */}
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              title="Download crisp vector SVG symbol chart"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export SVG</span>
            </button>
          </div>
        </div>
      )}

      {/* Swatch notice strip if rows/stitches are proportionally scaled */}
      {chart.isSwatchPreview && chart.swatchNote && !printMode && (
        <div className="px-4 py-2 bg-amber-50/70 border-b border-amber-200/70 text-xs text-amber-900 flex items-center gap-2">
          <Info className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <span>{chart.swatchNote}</span>
        </div>
      )}

      {/* Main Drafting Paper SVG Canvas */}
      <div
        className={`relative overflow-auto ${
          printMode
            ? "bg-white py-2"
            : compact
            ? "bg-[#FDFBF7] max-h-[380px]"
            : "bg-[#FDFBF7] max-h-[540px]"
        }`}
        style={
          printMode
            ? undefined
            : {
                backgroundImage:
                  "radial-gradient(rgba(148, 163, 184, 0.25) 1px, transparent 1px)",
                backgroundSize: "18px 18px",
              }
        }
      >
        <div className="flex items-center justify-center p-4 sm:p-6 min-w-fit">
          {/* CIRCULAR / RADIAL CHART SVG */}
          {chart.layout === "round" && radialGeometry && (
            <svg
              ref={svgRef}
              viewBox={`${-radialGeometry.maxExtent} ${-radialGeometry.maxExtent} ${
                radialGeometry.maxExtent * 2
              } ${radialGeometry.maxExtent * 2}`}
              style={{
                width: printMode
                  ? "340px"
                  : `${Math.round(Math.min(540, Math.max(320, radialGeometry.maxExtent * 2.15)) * zoom)}px`,
                height: "auto",
                maxWidth: printMode ? "100%" : "none",
              }}
              className="select-none"
            >
              {/* Subtle drafting crosshair guides */}
              <line
                x1={-radialGeometry.maxExtent + 16}
                y1={0}
                x2={radialGeometry.maxExtent - 16}
                y2={0}
                stroke="#E2E8F0"
                strokeWidth={0.8}
                strokeDasharray="4 4"
              />
              <line
                x1={0}
                y1={-radialGeometry.maxExtent + 16}
                x2={0}
                y2={radialGeometry.maxExtent - 16}
                stroke="#E2E8F0"
                strokeWidth={0.8}
                strokeDasharray="4 4"
              />

              {/* Center Magic Ring or Starting Loop */}
              <g>
                {chart.hasMagicRing ? (
                  <>
                    <circle
                      cx={0}
                      cy={0}
                      r={14}
                      fill="#FEF3C7"
                      fillOpacity={printMode ? 0 : 0.65}
                      stroke={printMode ? PRINT_INK : "#B45309"}
                      strokeWidth={2}
                      strokeDasharray="4 2.5"
                    />
                    <circle
                      cx={0}
                      cy={0}
                      r={7}
                      fill="none"
                      stroke={printMode ? PRINT_INK : "#B45309"}
                      strokeWidth={1.6}
                    />
                    <text
                      x={0}
                      y={2.5}
                      textAnchor="middle"
                      fontSize={7.5}
                      fontWeight={800}
                      fill={printMode ? PRINT_INK : "#92400E"}
                      fontFamily="ui-monospace, SFMono-Regular, monospace"
                    >
                      MR
                    </text>
                  </>
                ) : (
                  <circle
                    cx={0}
                    cy={0}
                    r={11}
                    fill="none"
                    stroke="#64748B"
                    strokeWidth={1.8}
                    strokeDasharray="3 2"
                  />
                )}
              </g>

              {/* Concentric Rounds */}
              {radialGeometry.ringSpecs.map((ring) => {
                const isSelected = activeRow?.stepId === ring.row.stepId && !printMode;
                const isDimmed =
                  !printMode &&
                  (hoveredRowIdx !== null || selectedRowIdx !== null) &&
                  !isSelected;
                const isDone = completedSteps.includes(ring.row.stepId);
                const ink = getRowColor(ring.row, ring.visualIdx);

                return (
                  <g
                    key={ring.row.stepId}
                    opacity={isDimmed ? 0.28 : 1}
                    className={printMode ? "" : "cursor-pointer transition-opacity duration-150"}
                    onMouseEnter={() => !printMode && setHoveredRowIdx(ring.visualIdx)}
                    onMouseLeave={() => !printMode && setHoveredRowIdx(null)}
                    onClick={() =>
                      !printMode &&
                      setSelectedRowIdx((prev) => (prev === ring.visualIdx ? null : ring.visualIdx))
                    }
                  >
                    {/* Subtle ring baseline guide */}
                    <circle
                      cx={0}
                      cy={0}
                      r={ring.innerRadius}
                      fill="none"
                      stroke={isSelected ? "#F59E0B" : isDone && !printMode ? "#A7F3D0" : "#E2E8F0"}
                      strokeWidth={isSelected ? 2.2 : 1}
                      strokeDasharray={isSelected ? "none" : "3 3"}
                    />

                    {/* Invisible wide hit-ring for effortless hover/click selection */}
                    {!printMode && (
                      <circle
                        cx={0}
                        cy={0}
                        r={(ring.innerRadius + ring.outerRadius) / 2}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={Math.max(18, ring.outerRadius - ring.innerRadius)}
                      />
                    )}

                    {/* Stitches arranged tangentially around ring */}
                    {ring.items.map((item, sIdx) => (
                      <g
                        key={sIdx}
                        transform={`translate(${item.x.toFixed(2)}, ${item.y.toFixed(2)}) rotate(${item.angleDeg.toFixed(
                          1
                        )}) scale(${ring.stitchScale.toFixed(2)})`}
                      >
                        <CrochetSymbolGlyph
                          type={item.type}
                          color={ink}
                          label={item.label}
                          strokeWidth={isSelected ? 2.25 : 1.85}
                        />
                      </g>
                    ))}

                    {/* Slip stitch join marker at start of round */}
                    {ring.row.joinWithSlSt && ring.items[0] && (
                      <circle
                        cx={ring.items[0].x * 1.06}
                        cy={ring.items[0].y * 1.06}
                        r={3.2}
                        fill={ink}
                        stroke="#FDFBF7"
                        strokeWidth={1}
                      />
                    )}

                    {/* Round number badge along top-right diagonal */}
                    {showRowNumbers && (
                      <g
                        transform={`translate(${(
                          (ring.innerRadius + 8) *
                          Math.cos((-42 * Math.PI) / 180)
                        ).toFixed(1)}, ${((ring.innerRadius + 8) * Math.sin((-42 * Math.PI) / 180)).toFixed(1)})`}
                      >
                        <rect
                          x={-13}
                          y={-8.5}
                          width={isDone ? 30 : 26}
                          height={15}
                          rx={4}
                          fill={isSelected ? "#D97706" : isDone && !printMode ? "#059669" : "#FFFFFF"}
                          stroke={isSelected ? "#B45309" : ink}
                          strokeWidth={1.1}
                        />
                        <text
                          x={isDone ? 2 : 0}
                          y={2.5}
                          textAnchor="middle"
                          fontSize={8.5}
                          fontWeight={800}
                          fill={isSelected || (isDone && !printMode) ? "#FFFFFF" : ink}
                          fontFamily="ui-monospace, SFMono-Regular, monospace"
                        >
                          {isDone ? `✓R${ring.visualIdx + 1}` : `R${ring.visualIdx + 1}`}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Counter-clockwise direction arrow outside outermost ring */}
              {showArrows && radialGeometry.ringSpecs.length > 0 && (
                <g>
                  {(() => {
                    const outer =
                      radialGeometry.ringSpecs[radialGeometry.ringSpecs.length - 1].outerRadius + 16;
                    const startRad = (-75 * Math.PI) / 180;
                    const endRad = (-108 * Math.PI) / 180;
                    const x1 = outer * Math.cos(startRad);
                    const y1 = outer * Math.sin(startRad);
                    const x2 = outer * Math.cos(endRad);
                    const y2 = outer * Math.sin(endRad);
                    return (
                      <>
                        <path
                          d={`M ${x1.toFixed(1)},${y1.toFixed(1)} A ${outer.toFixed(1)},${outer.toFixed(
                            1
                          )} 0 0 0 ${x2.toFixed(1)},${y2.toFixed(1)}`}
                          fill="none"
                          stroke="#64748B"
                          strokeWidth={1.5}
                          strokeLinecap="round"
                        />
                        <polygon
                          points={`${x2.toFixed(1)},${y2.toFixed(1)} ${(x2 + 6).toFixed(1)},${(
                            y2 - 2
                          ).toFixed(1)} ${(x2 + 3.5).toFixed(1)},${(y2 + 4.5).toFixed(1)}`}
                          fill="#64748B"
                        />
                        <text
                          x={0}
                          y={-outer - 6}
                          textAnchor="middle"
                          fontSize={8.5}
                          fontWeight={700}
                          fill="#64748B"
                          fontFamily="ui-sans-serif, system-ui, sans-serif"
                        >
                          Work counter-clockwise
                        </text>
                      </>
                    );
                  })()}
                </g>
              )}
            </svg>
          )}

          {/* FLAT ROW / GRID CHART SVG */}
          {chart.layout === "flat" && flatGeometry && (
            <svg
              ref={svgRef}
              viewBox={`0 0 ${flatGeometry.totalWidth} ${flatGeometry.totalHeight}`}
              style={{
                width: printMode
                  ? "100%"
                  : `${Math.round(Math.min(680, Math.max(380, flatGeometry.totalWidth)) * zoom)}px`,
                height: "auto",
                maxWidth: printMode ? "100%" : "none",
              }}
              className="select-none"
            >
              {/* Reading Guide Header */}
              <text
                x={flatGeometry.leftMargin + flatGeometry.contentWidth / 2}
                y={18}
                textAnchor="middle"
                fontSize={10}
                fontWeight={700}
                fill="#64748B"
                fontFamily="ui-sans-serif, system-ui, sans-serif"
              >
                Read Bottom to Top · Odd Rows Right-to-Left (RS) · Even Rows Left-to-Right (WS)
              </text>

              {flatGeometry.rowSpecs.map((spec) => {
                const isSelected = activeRow?.stepId === spec.row.stepId && !printMode;
                const isDimmed =
                  !printMode &&
                  (hoveredRowIdx !== null || selectedRowIdx !== null) &&
                  !isSelected;
                const isDone = completedSteps.includes(spec.row.stepId);
                const ink = getRowColor(spec.row, spec.visualIdx);
                const rowBandTop = spec.baselineY - spec.rowHeight + 6;

                return (
                  <g
                    key={spec.row.stepId}
                    opacity={isDimmed ? 0.28 : 1}
                    className={printMode ? "" : "cursor-pointer transition-opacity duration-150"}
                    onMouseEnter={() => !printMode && setHoveredRowIdx(spec.visualIdx)}
                    onMouseLeave={() => !printMode && setHoveredRowIdx(null)}
                    onClick={() =>
                      !printMode &&
                      setSelectedRowIdx((prev) => (prev === spec.visualIdx ? null : spec.visualIdx))
                    }
                  >
                    {/* Interactive highlight band */}
                    <rect
                      x={10}
                      y={rowBandTop}
                      width={flatGeometry.totalWidth - 20}
                      height={spec.rowHeight - 2}
                      rx={8}
                      fill={
                        isSelected
                          ? "#FEF3C7"
                          : isDone && !printMode
                          ? "#ECFDF5"
                          : "transparent"
                      }
                      fillOpacity={isSelected ? 0.65 : isDone ? 0.55 : 0}
                      stroke={isSelected ? "#F59E0B" : "transparent"}
                      strokeWidth={1.2}
                    />

                    {/* Subtle row baseline */}
                    <line
                      x1={flatGeometry.leftMargin - 8}
                      y1={spec.baselineY + 1}
                      x2={flatGeometry.leftMargin + flatGeometry.contentWidth + 8}
                      y2={spec.baselineY + 1}
                      stroke="#E2E8F0"
                      strokeWidth={0.9}
                      strokeDasharray="3 3"
                    />

                    {/* Turning Chain Stack on Starting Edge */}
                    {spec.row.turningChains > 0 && (
                      <g>
                        {Array.from({ length: spec.row.turningChains }).map((_, tcIdx) => (
                          <g
                            key={tcIdx}
                            transform={`translate(${spec.turningChainX}, ${
                              spec.baselineY - 4 - tcIdx * 9
                            }) rotate(90) scale(0.78)`}
                          >
                            <CrochetSymbolGlyph type="ch" color={ink} strokeWidth={1.9} />
                          </g>
                        ))}
                      </g>
                    )}

                    {/* Stitches in the Row */}
                    {spec.items.map((item, sIdx) => (
                      <g key={sIdx} transform={`translate(${item.x.toFixed(1)}, ${spec.baselineY.toFixed(1)})`}>
                        <CrochetSymbolGlyph
                          type={item.type}
                          color={ink}
                          label={item.label}
                          strokeWidth={isSelected ? 2.2 : 1.85}
                        />
                      </g>
                    ))}

                    {/* Row Number Label + Reading Direction Arrow */}
                    {showRowNumbers && (
                      <g
                        transform={`translate(${
                          spec.row.direction === "rtl"
                            ? flatGeometry.leftMargin + flatGeometry.contentWidth + 46
                            : 36
                        }, ${spec.baselineY - spec.rowHeight / 2 + 6})`}
                      >
                        <rect
                          x={-24}
                          y={-10}
                          width={48}
                          height={20}
                          rx={5}
                          fill={isSelected ? "#D97706" : isDone && !printMode ? "#059669" : "#FFFFFF"}
                          stroke={isSelected ? "#B45309" : ink}
                          strokeWidth={1.1}
                        />
                        <text
                          x={0}
                          y={3.5}
                          textAnchor="middle"
                          fontSize={9}
                          fontWeight={800}
                          fill={isSelected || (isDone && !printMode) ? "#FFFFFF" : ink}
                          fontFamily="ui-monospace, SFMono-Regular, monospace"
                        >
                          {isDone ? "✓ " : ""}
                          {spec.row.isFoundation ? "Ch" : `R${spec.visualIdx}`}
                        </text>

                        {/* Direction Flow Arrow */}
                        {showArrows && !spec.row.isFoundation && (
                          <text
                            x={0}
                            y={18}
                            textAnchor="middle"
                            fontSize={9.5}
                            fontWeight={800}
                            fill={ink}
                          >
                            {spec.row.direction === "rtl" ? "← RS" : "WS →"}
                          </text>
                        )}
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        {/* Notice if very long patterns truncated extra rings/rows */}
        {!printMode &&
          ((radialGeometry && radialGeometry.truncatedRings > 0) ||
            (flatGeometry && flatGeometry.truncatedRows > 0)) && (
            <div className="text-center pb-3 text-xs text-slate-500">
              Showing first{" "}
              {radialGeometry
                ? radialGeometry.ringSpecs.length
                : flatGeometry?.rowSpecs.length}{" "}
              charted {chart.layout === "round" ? "rounds" : "rows"} for visual clarity (+
              {radialGeometry ? radialGeometry.truncatedRings : flatGeometry?.truncatedRows} more in written steps)
            </div>
          )}
      </div>

      {/* Interactive Selected Row / Round Inspector (hidden in printMode) */}
      {!printMode && activeRow && (
        <div className="px-4 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded-md">
                {activeRow.stepLabel}
              </span>
              {activeRow.stitchCountLabel && (
                <span className="text-xs font-semibold text-slate-600 tabular-nums">
                  {activeRow.stitchCountLabel}
                </span>
              )}
              {activeRow.repeatRangeBadge && (
                <span className="text-xs font-semibold text-slate-500">
                  · {activeRow.repeatRangeBadge}
                </span>
              )}
              {completedSteps.includes(activeRow.stepId) && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Completed
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-medium">
              {activeRow.instruction}
            </p>

            {/* Per-symbol count breakdown */}
            {activeRowBreakdown.length > 0 && (
              <div className="flex items-center flex-wrap gap-x-3 gap-y-1 pt-1 text-xs text-slate-600">
                <span className="font-semibold text-slate-500">Symbols in row:</span>
                {activeRowBreakdown.map(([symType, count]) => (
                  <span key={symType} className="inline-flex items-center gap-1 font-mono text-slate-700 tabular-nums">
                    <CrochetSymbolIcon type={symType} size={15} color="#334155" />
                    <span>
                      {count}× {getSymbolDisplayAbbr(symType, terminology)}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {onToggleStep && (
            <button
              type="button"
              onClick={() => onToggleStep(activeRow.stepId)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                completedSteps.includes(activeRow.stepId)
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-white hover:bg-amber-50 text-slate-800 border border-slate-300 hover:border-amber-400"
              }`}
            >
              {completedSteps.includes(activeRow.stepId) ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Completed</span>
                </>
              ) : (
                <>
                  <Circle className="w-4 h-4 text-amber-600" />
                  <span>Mark Step Done</span>
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* Dynamic CYC Symbol Key Legend */}
      <div
        className={`${
          printMode
            ? "pt-2 mt-2 border-t border-slate-300"
            : "px-4 py-3.5 bg-white border-t border-slate-200"
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
            {!printMode && <Sparkles className="w-3.5 h-3.5 text-amber-600" />}
            CYC Symbol Key ({terminology} Terms)
          </span>
          {!printMode && (
            <span className="text-2xs text-slate-400">Hover or click any row/round above to inspect</span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {chart.usedSymbols.map((symType) => (
            <div
              key={symType}
              className={`flex items-center gap-2.5 p-2 rounded-xl border ${
                printMode ? "border-slate-200 bg-white" : "border-slate-200/80 bg-slate-50/70"
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                <CrochetSymbolIcon type={symType} size={22} color={printMode ? PRINT_INK : "#1E293B"} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 truncate">
                  {getSymbolDisplayAbbr(symType, terminology)}
                </div>
                <div className="text-2xs text-slate-500 truncate">
                  {getSymbolDisplayName(symType, terminology)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
