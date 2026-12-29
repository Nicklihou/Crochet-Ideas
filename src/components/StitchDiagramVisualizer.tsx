import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Info, Eye, Layers, Grid2X2 } from "lucide-react";
import { StitchGuideItem, TerminologyType } from "../types";
import {
  getSymbolDisplayAbbr,
  mapStitchGuideToSymbol,
  parseCustomTextToChart,
} from "../utils/crochetChartParser";
import { CrochetSymbolChart, CrochetSymbolIcon } from "./CrochetSymbolChart";

interface Props {
  stitch: StitchGuideItem;
  terminology: TerminologyType;
}

export const StitchDiagramVisualizer: React.FC<Props> = ({ stitch, terminology }) => {
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [showAnatomyInfo, setShowAnatomyInfo] = useState(false);
  const [diagramMode, setDiagramMode] = useState<"anatomy" | "swatch">("anatomy");

  const currentStep = stitch.steps[activeStepIndex] || stitch.steps[0];
  const displayName = terminology === "UK" ? stitch.nameUK : stitch.nameUS;
  const displayAbbr = terminology === "UK" ? stitch.abbrUK : stitch.abbrUS;
  const symbolType = mapStitchGuideToSymbol(stitch);

  // Build an authentic mini symbol chart swatch demonstrating this exact stitch in context
  const miniSwatchChart = useMemo(() => {
    const abbr = getSymbolDisplayAbbr(symbolType, terminology);
    let sampleText = "";
    let layout: "round" | "flat" = "flat";

    if (symbolType === "magic_ring" || symbolType === "inc" || symbolType === "dec") {
      layout = "round";
      sampleText =
        symbolType === "dec"
          ? `Rnd 1: 6 ${terminology === "UK" ? "dc" : "sc"} into MR (6 sts)\nRnd 2: inc in every st around (12 sts)\nRnd 3: (1 ${terminology === "UK" ? "dc" : "sc"}, inv-dec) x 4 (8 sts)`
          : `Rnd 1: 6 ${terminology === "UK" ? "dc" : "sc"} into MR (6 sts)\nRnd 2: inc in every st around (12 sts)\nRnd 3: (1 ${terminology === "UK" ? "dc" : "sc"}, inc) x 6 (18 sts)`;
    } else if (symbolType === "ch") {
      sampleText = `Foundation: ch 10 (10 ch)\nRow 1: ch 1, ${terminology === "UK" ? "dc" : "sc"} in each ch across. Turn. (10 sts)`;
    } else if (symbolType === "slst") {
      sampleText = `Foundation: ch 10 (10 ch)\nRow 1: ch 1, ${terminology === "UK" ? "dc" : "sc"} in each ch across. Turn. (10 sts)\nRow 2: sl st in each st across. (10 sl st)`;
    } else if (symbolType === "bobble" || symbolType === "cluster") {
      const baseSt = terminology === "UK" ? "dc" : "sc";
      sampleText = `Foundation: ch 10 (10 ch)\nRow 1: ch 1, ${baseSt} in each ch across. Turn. (9 sts)\nRow 2: ch 2, *${symbolType === "bobble" ? "bobble" : "cluster"}, ${baseSt}*. Repeat across. Turn. (9 sts)\nRow 3: ch 1, ${baseSt} in each st across. Turn. (9 sts)`;
    } else {
      const tc = symbolType === "tr" ? "ch 4" : symbolType === "dc" ? "ch 3" : symbolType === "hdc" ? "ch 2" : "ch 1";
      sampleText = `Foundation: ch 10 (10 ch)\nRow 1: ${abbr} in each ch across. Turn. (9 ${abbr})\nRow 2: ${tc}, ${abbr} in each st across. Turn. (9 ${abbr})\nRow 3: ${tc}, ${abbr} in each st across. Turn. (9 ${abbr})`;
    }

    return parseCustomTextToChart(sampleText, `${displayName} Swatch`, terminology, layout);
  }, [symbolType, terminology, displayName]);

  // Render dynamic SVG diagram according to stitch type & step
  const renderStitchDiagram = () => {
    switch (stitch.svgDiagramType) {
      case "chain":
        return (
          <svg viewBox="0 0 300 160" className="w-full h-40">
            <defs>
              <linearGradient id="yarnGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
              <linearGradient id="hookGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#94a3b8" />
                <stop offset="100%" stopColor="#64748b" />
              </linearGradient>
            </defs>
            <path
              d="M 30,100 C 45,70 65,70 80,100 C 95,130 115,130 130,100 C 145,70 165,70 180,100 C 195,130 215,130 230,100"
              fill="none"
              stroke="#cbd5e1"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <ellipse
              cx="230"
              cy="80"
              rx="18"
              ry="26"
              fill="none"
              stroke="url(#yarnGrad)"
              strokeWidth="8"
              transform="rotate(20 230 80)"
            />
            <path
              d="M 190,40 L 260,110 L 252,118 Q 238,105 240,90 Q 242,75 255,70"
              fill="none"
              stroke="url(#hookGrad)"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <text x="50" y="145" className="text-xs fill-slate-500 font-medium">Foundation chain V-loops</text>
            <text x="200" y="42" className="text-xs fill-amber-700 font-bold">Working Loop</text>
          </svg>
        );

      case "magic-ring":
        return (
          <svg viewBox="0 0 300 160" className="w-full h-40">
            <defs>
              <radialGradient id="ringGrad" cx="50%" cy="50%" r="50%">
                <stop offset="60%" stopColor="#fef3c7" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#fde68a" stopOpacity="0.2" />
              </radialGradient>
            </defs>
            <circle cx="140" cy="80" r="45" fill="url(#ringGrad)" stroke="#f59e0b" strokeWidth="6" strokeDasharray="6 3" />
            <circle cx="140" cy="80" r="10" fill="#f59e0b" opacity="0.3" />
            {[0, 60, 120, 180, 240, 300].map((deg, i) => {
              const rad = (deg * Math.PI) / 180;
              const x = 140 + 45 * Math.cos(rad);
              const y = 80 + 45 * Math.sin(rad);
              return (
                <g key={i} transform={`translate(${x}, ${y})`}>
                  <circle r="6" fill="#059669" />
                  <text y="3" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="bold">
                    {i + 1}
                  </text>
                </g>
              );
            })}
            <path d="M 140,125 Q 180,145 250,135" fill="none" stroke="#dc2626" strokeWidth="4" strokeDasharray="4 2" />
            <text x="195" y="152" className="text-xs fill-rose-600 font-bold">Pull tail to close hole</text>
            <text x="110" y="84" className="text-xs fill-amber-900 font-semibold">Magic Ring</text>
          </svg>
        );

      case "bobble":
      case "cluster":
        return (
          <svg viewBox="0 0 300 160" className="w-full h-40">
            <path d="M 20,132 L 280,132" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
            {/* Neighbor stitches */}
            {[65, 225].map((x) => (
              <g key={x} opacity={0.45}>
                <line x1={x} y1={132} x2={x} y2={95} stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
                <line x1={x - 10} y1={113} x2={x + 10} y2={113} stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
              </g>
            ))}
            {/* Active 3D Bobble / Cluster */}
            <g stroke="#b45309" strokeWidth="5" fill="none" strokeLinecap="round">
              <path d="M 145,130 C 110,105 110,65 145,42" />
              <path d="M 145,130 C 127,102 127,68 145,42" stroke="#d97706" />
              <line x1="145" y1="130" x2="145" y2="42" stroke="#f59e0b" />
              <path d="M 145,130 C 163,102 163,68 145,42" stroke="#d97706" />
              <path d="M 145,130 C 180,105 180,65 145,42" />
            </g>
            <line x1="125" y1="42" x2="165" y2="42" stroke="#0f766e" strokeWidth="5.5" strokeLinecap="round" />
            <text x="178" y="45" className="text-xs fill-teal-800 font-bold">Unified Top Closure</text>
            <text x="184" y="92" className="text-xs fill-amber-800 font-medium">3-5 Partial Posts</text>
            <text x="30" y="150" className="text-xs fill-slate-400">Anchored in single stitch</text>
          </svg>
        );

      case "slip-stitch":
        return (
          <svg viewBox="0 0 300 160" className="w-full h-40">
            <path d="M 25,115 L 275,115" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
            {[60, 105, 150, 195, 240].map((x, idx) => (
              <g key={x}>
                <circle cx={x} cy={104} r={idx === 2 ? 9 : 6} fill={idx === 2 ? "#d97706" : "#64748b"} opacity={idx === 2 ? 1 : 0.45} />
              </g>
            ))}
            <path d="M 130,82 Q 150,62 170,82" fill="none" stroke="#0f766e" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="4 3" />
            <text x="108" y="54" className="text-xs fill-teal-800 font-bold">Pull straight through both loops</text>
            <text x="85" y="144" className="text-xs fill-slate-500 font-medium">Zero-height flat join (CYC filled dot)</text>
          </svg>
        );

      case "single":
      case "half-double":
      case "double":
      case "treble":
      default:
        return (
          <svg viewBox="0 0 300 160" className="w-full h-40">
            <path d="M 20,130 L 280,130" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
            {[50, 95, 140, 185, 230].map((x, idx) => {
              const topY =
                stitch.svgDiagramType === "treble"
                  ? 34
                  : stitch.svgDiagramType === "double"
                  ? 48
                  : stitch.svgDiagramType === "half-double"
                  ? 64
                  : 82;
              return (
                <g key={idx} opacity={x === 140 ? 1 : 0.4}>
                  <path
                    d={`M ${x},130 L ${x},${topY}`}
                    stroke={x === 140 ? "#0f766e" : "#64748b"}
                    strokeWidth={x === 140 ? 6 : 4}
                    strokeLinecap="round"
                  />
                  {/* Diagonal yarn-over slashes on tall posts */}
                  {(stitch.svgDiagramType === "double" || stitch.svgDiagramType === "treble") && (
                    <line
                      x1={x - 10}
                      y1={96}
                      x2={x + 10}
                      y2={84}
                      stroke={x === 140 ? "#b45309" : "#64748b"}
                      strokeWidth={3.5}
                      strokeLinecap="round"
                    />
                  )}
                  {stitch.svgDiagramType === "treble" && (
                    <line
                      x1={x - 10}
                      y1={74}
                      x2={x + 10}
                      y2={62}
                      stroke={x === 140 ? "#b45309" : "#64748b"}
                      strokeWidth={3.5}
                      strokeLinecap="round"
                    />
                  )}
                  <path
                    d={`M ${x - 12},${topY} Q ${x},${topY - 9} ${x + 12},${topY}`}
                    fill="none"
                    stroke={x === 140 ? "#d97706" : "#94a3b8"}
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
            <circle cx="140" cy="45" r="16" fill="none" stroke="#d97706" strokeWidth="2" strokeDasharray="3 3" />
            <text x="162" y="47" className="text-xs fill-amber-800 font-bold">Top 'V' Crown (Front + Back)</text>
            <text x="162" y="92" className="text-xs fill-teal-800 font-medium">Post Body ({stitch.heightRatio})</text>
            <text x="30" y="148" className="text-xs fill-slate-400">Base row / foundation</text>
          </svg>
        );
    }
  };

  return (
    <div id={`visualizer-${stitch.id}`} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-white border border-amber-300 flex items-center justify-center shrink-0 shadow-2xs">
            <CrochetSymbolIcon type={symbolType} size={26} color="#92400E" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-base flex items-center gap-2">
              {displayName}
              <span className="text-xs font-mono font-bold text-slate-600">
                ({displayAbbr})
              </span>
            </h4>
            <p className="text-xs text-slate-500">
              Height: {stitch.heightRatio} · Turning: {stitch.turningChain}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Diagram mode switcher */}
          <div className="inline-flex bg-white border border-slate-200 rounded-lg p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setDiagramMode("anatomy")}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                diagramMode === "anatomy"
                  ? "bg-amber-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Anatomy
            </button>
            <button
              type="button"
              onClick={() => setDiagramMode("swatch")}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors inline-flex items-center gap-1 whitespace-nowrap ${
                diagramMode === "swatch"
                  ? "bg-amber-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Grid2X2 className="w-3 h-3" />
              <span>Symbol Chart</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAnatomyInfo(!showAnatomyInfo)}
            className="flex items-center gap-1 text-xs text-slate-600 hover:text-amber-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 transition-colors whitespace-nowrap"
          >
            <Info className="w-3.5 h-3.5" />
            <span>{showAnatomyInfo ? "Hide Loops" : "Loops"}</span>
          </button>
        </div>
      </div>

      {/* SVG Diagram Canvas OR Live Symbol Chart Swatch */}
      {diagramMode === "anatomy" ? (
        <div className="bg-[#FDFBF7] rounded-xl border border-slate-200/80 p-2 shadow-xs mb-4">
          {renderStitchDiagram()}
        </div>
      ) : (
        <div className="mb-4">
          <CrochetSymbolChart
            chart={miniSwatchChart}
            terminology={terminology}
            compact
          />
        </div>
      )}

      {/* Anatomy Guide Accordion */}
      {showAnatomyInfo && (
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-3.5 mb-4 text-xs space-y-2 text-slate-700">
          <div className="flex items-start gap-2">
            <Layers className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-slate-900">Where to insert hook:</span>{" "}
              {stitch.whereToInsert}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-amber-200/50">
            <div>
              <span className="font-semibold text-amber-900">Front Loop Only (FLO):</span> The loop closest to you.
            </div>
            <div>
              <span className="font-semibold text-amber-900">Back Loop Only (BLO):</span> The loop farthest from you; creates elastic ribbing.
            </div>
          </div>
        </div>
      )}

      {/* Interactive Step-by-Step Player */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
          <span className="flex items-center gap-1.5 text-amber-800">
            <Eye className="w-4 h-4" />
            Step {activeStepIndex + 1} of {stitch.steps.length}: {currentStep.title}
          </span>
          <div className="flex gap-1.5">
            <button
              disabled={activeStepIndex === 0}
              onClick={() => setActiveStepIndex((prev) => Math.max(0, prev - 1))}
              className="p-1 rounded-md border border-slate-200 bg-white text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100"
              title="Previous Step"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={activeStepIndex === stitch.steps.length - 1}
              onClick={() => setActiveStepIndex((prev) => Math.min(stitch.steps.length - 1, prev + 1))}
              className="p-1 rounded-md border border-slate-200 bg-white text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100"
              title="Next Step"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Step details card */}
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <p className="text-sm text-slate-800 mb-2 leading-relaxed">{currentStep.description}</p>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-100/70 border border-amber-300/60 rounded-md text-xs font-medium text-amber-900">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-ping" />
            <span>Yarn Action: {currentStep.yarnAction}</span>
          </div>
        </div>

        {/* Stepper Progress dots */}
        <div className="flex items-center justify-center gap-2 pt-1">
          {stitch.steps.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setActiveStepIndex(idx)}
              className={`h-2 rounded-full transition-all ${
                idx === activeStepIndex
                  ? "w-6 bg-amber-600"
                  : "w-2 bg-slate-300 hover:bg-slate-400"
              }`}
              title={`Jump to step ${idx + 1}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
