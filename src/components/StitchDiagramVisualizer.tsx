import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Info, Eye, Layers } from "lucide-react";
import { StitchGuideItem, TerminologyType } from "../types";

interface Props {
  stitch: StitchGuideItem;
  terminology: TerminologyType;
}

export const StitchDiagramVisualizer: React.FC<Props> = ({ stitch, terminology }) => {
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [showAnatomyInfo, setShowAnatomyInfo] = useState(false);

  const currentStep = stitch.steps[activeStepIndex] || stitch.steps[0];
  const displayName = terminology === "UK" ? stitch.nameUK : stitch.nameUS;
  const displayAbbr = terminology === "UK" ? stitch.abbrUK : stitch.abbrUS;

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
            {/* Background base chain loops */}
            <path
              d="M 30,100 C 45,70 65,70 80,100 C 95,130 115,130 130,100 C 145,70 165,70 180,100 C 195,130 215,130 230,100"
              fill="none"
              stroke="#cbd5e1"
              strokeWidth="10"
              strokeLinecap="round"
            />
            {/* Active loop on hook */}
            <ellipse
              cx="230"
              cy="80"
              rx="18"
              ry="26"
              fill="none"
              stroke="url(#yarnGrad)"
              strokeWidth="8"
              transform="rotate(20 230 80)"
              className="animate-pulse"
            />
            {/* Crochet Hook */}
            <path
              d="M 190,40 L 260,110 L 252,118 Q 238,105 240,90 Q 242,75 255,70"
              fill="none"
              stroke="url(#hookGrad)"
              strokeWidth="6"
              strokeLinecap="round"
            />
            {/* Labels */}
            <text x="50" y="145" className="text-xs fill-slate-500 font-medium">Foundation chain V-loops</text>
            <text x="210" y="45" className="text-xs fill-amber-600 font-bold">Working Loop</text>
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
            {/* Center stitches along circumference */}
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
            {/* Tail string to pull */}
            <path d="M 140,125 Q 180,145 250,135" fill="none" stroke="#dc2626" strokeWidth="4" strokeDasharray="4 2" />
            <text x="220" y="150" className="text-xs fill-rose-600 font-bold">Pull tail to close hole</text>
            <text x="115" y="84" className="text-xs fill-amber-800 font-semibold">Magic Ring</text>
          </svg>
        );

      case "single":
      case "half-double":
      case "double":
      case "treble":
      default:
        return (
          <svg viewBox="0 0 300 160" className="w-full h-40">
            <defs>
              <linearGradient id="stitchGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#3b82f6" />
                <stop offset="100%" stopColor="#1d4ed8" />
              </linearGradient>
            </defs>
            {/* Base row stitches */}
            <path d="M 20,130 L 280,130" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
            {[50, 95, 140, 185, 230].map((x, idx) => (
              <g key={idx} opacity={x === 140 ? 1 : 0.45}>
                {/* Vertical post */}
                <path
                  d={`M ${x},130 L ${x},${stitch.svgDiagramType === "double" ? 50 : stitch.svgDiagramType === "treble" ? 35 : 75}`}
                  stroke={x === 140 ? "#2563eb" : "#64748b"}
                  strokeWidth={x === 140 ? 6 : 4}
                  strokeLinecap="round"
                />
                {/* Top V loop */}
                <path
                  d={`M ${x - 12},${stitch.svgDiagramType === "double" ? 50 : stitch.svgDiagramType === "treble" ? 35 : 75} Q ${x},${(stitch.svgDiagramType === "double" ? 50 : stitch.svgDiagramType === "treble" ? 35 : 75) - 10} ${x + 12},${stitch.svgDiagramType === "double" ? 50 : stitch.svgDiagramType === "treble" ? 35 : 75}`}
                  fill="none"
                  stroke={x === 140 ? "#f59e0b" : "#94a3b8"}
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </g>
            ))}
            {/* Annotation for active stitch */}
            <circle cx="140" cy="45" r="16" fill="none" stroke="#f59e0b" strokeWidth="2" strokeDasharray="3 3" />
            <text x="160" y="48" className="text-xs fill-amber-700 font-bold">Top 'V' Crown (Front + Back Loops)</text>
            <text x="160" y="90" className="text-xs fill-blue-700 font-medium">Stitch Post Body ({stitch.heightRatio})</text>
            <text x="30" y="148" className="text-xs fill-slate-400">Base row / foundation</text>
          </svg>
        );
    }
  };

  return (
    <div id={`visualizer-${stitch.id}`} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-900 font-bold text-sm">
            {stitch.symbolCode}
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-base flex items-center gap-2">
              {displayName}
              <span className="text-xs font-mono px-2 py-0.5 bg-slate-200 text-slate-700 rounded-full">
                {displayAbbr}
              </span>
            </h4>
            <p className="text-xs text-slate-500">Height: {stitch.heightRatio} • Turning: {stitch.turningChain}</p>
          </div>
        </div>

        <button
          onClick={() => setShowAnatomyInfo(!showAnatomyInfo)}
          className="flex items-center gap-1 text-xs text-slate-600 hover:text-amber-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1 transition-colors"
        >
          <Info className="w-3.5 h-3.5" />
          <span>{showAnatomyInfo ? "Hide Anatomy" : "Stitch Anatomy"}</span>
        </button>
      </div>

      {/* SVG Diagram Canvas */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-2 shadow-xs mb-4">
        {renderStitchDiagram()}
      </div>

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
