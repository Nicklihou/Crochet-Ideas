import React, { useMemo, useState } from "react";
import {
  Search,
  Sparkles,
  BookOpen,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Grid2X2,
  Plus,
  RotateCcw,
} from "lucide-react";
import { STITCH_GUIDES, YARN_WEIGHTS, HOOK_CONVERSION_TABLE, CROCHET_FAQS } from "../data/crochetKnowledge";
import { StitchGuideItem, TerminologyType, SkillLevel } from "../types";
import { StitchDiagramVisualizer } from "./StitchDiagramVisualizer";
import {
  CHART_PRESETS,
  CrochetSymbolType,
  getSymbolDisplayAbbr,
  getSymbolDisplayName,
  mapStitchGuideToSymbol,
  parseCustomTextToChart,
  SYMBOL_LIST_ORDERED,
} from "../utils/crochetChartParser";
import { CrochetSymbolChart, CrochetSymbolIcon } from "./CrochetSymbolChart";

interface Props {
  terminology: TerminologyType;
  onSelectStitchForTracker?: (stitch: StitchGuideItem) => void;
  onAskDoctor?: (question: string) => void;
}

const PALETTE_SYMBOLS: { type: CrochetSymbolType; insertUS: string; insertUK: string }[] = [
  { type: "ch", insertUS: "ch 1", insertUK: "ch 1" },
  { type: "slst", insertUS: "sl st", insertUK: "sl st" },
  { type: "sc", insertUS: "sc", insertUK: "dc" },
  { type: "hdc", insertUS: "hdc", insertUK: "htr" },
  { type: "dc", insertUS: "dc", insertUK: "tr" },
  { type: "tr", insertUS: "tr", insertUK: "dtr" },
  { type: "inc", insertUS: "inc", insertUK: "inc" },
  { type: "dec", insertUS: "dec", insertUK: "dec" },
  { type: "shell", insertUS: "3 dc in same st", insertUK: "3 tr in same st" },
  { type: "bobble", insertUS: "bobble", insertUK: "bobble" },
  { type: "cluster", insertUS: "cluster", insertUK: "cluster" },
  { type: "fpdc", insertUS: "fpdc", insertUK: "fptr" },
  { type: "bpdc", insertUS: "bpdc", insertUK: "bptr" },
  { type: "blo_hdc", insertUS: "hdc in BLO", insertUK: "htr in BLO" },
];

export const StitchDictionary: React.FC<Props> = ({ terminology, onAskDoctor }) => {
  const [activeTab, setActiveTab] = useState<
    "stitches" | "chartStudio" | "terms" | "yarnWeights" | "hooks" | "faq"
  >("stitches");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("All");
  const [expandedStitchId, setExpandedStitchId] = useState<string>("single-crochet");

  // Symbol Chart Studio state
  const [selectedPresetId, setSelectedPresetId] = useState<string>(CHART_PRESETS[0].id);
  const [chartTitle, setChartTitle] = useState<string>(CHART_PRESETS[0].name);
  const [customPatternText, setCustomPatternText] = useState<string>(CHART_PRESETS[0].patternText);
  const [chartLayoutMode, setChartLayoutMode] = useState<"auto" | "round" | "flat">("auto");

  const generatedStudioChart = useMemo(
    () => parseCustomTextToChart(customPatternText, chartTitle, terminology, chartLayoutMode),
    [customPatternText, chartTitle, terminology, chartLayoutMode]
  );

  const handleLoadPreset = (presetId: string) => {
    const preset = CHART_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setChartTitle(preset.name);
    setCustomPatternText(preset.patternText);
    setChartLayoutMode("auto");
  };

  const handleAppendSymbolToken = (token: string) => {
    setCustomPatternText((prev) => {
      const trimmed = prev.trimEnd();
      if (!trimmed) return `Row 1: ${token}`;
      const lines = trimmed.split("\n");
      const lastLine = lines[lines.length - 1];
      const separator = lastLine.trim().endsWith(":") || lastLine.trim().endsWith(",") ? " " : ", ";
      lines[lines.length - 1] = `${lastLine}${separator}${token}`;
      return lines.join("\n");
    });
  };

  const handleAddNewChartRow = () => {
    setCustomPatternText((prev) => {
      const lines = prev.trim().split("\n").filter(Boolean);
      const isRound = generatedStudioChart.layout === "round";
      const nextNum = lines.length + 1;
      const prefix = isRound ? `Rnd ${nextNum}: ` : `Row ${nextNum}: `;
      const defaultStitch = terminology === "UK" ? "dc" : "sc";
      return `${prev.trimEnd()}\n${prefix}${defaultStitch} in each st ${isRound ? "around" : "across"}`;
    });
  };

  const categories = ["All", "Foundations", "Basic Stitches", "Tall Stitches", "Textures & Clusters", "Shaping & Increases"];
  const difficulties: ("All" | SkillLevel)[] = ["All", "Beginner", "Easy", "Intermediate"];

  const filteredStitches = STITCH_GUIDES.filter((stitch) => {
    const nameMatch =
      stitch.nameUS.toLowerCase().includes(searchQuery.toLowerCase()) ||
      stitch.nameUK.toLowerCase().includes(searchQuery.toLowerCase()) ||
      stitch.abbrUS.toLowerCase().includes(searchQuery.toLowerCase()) ||
      stitch.abbrUK.toLowerCase().includes(searchQuery.toLowerCase()) ||
      stitch.description.toLowerCase().includes(searchQuery.toLowerCase());

    const categoryMatch = selectedCategory === "All" || stitch.category === selectedCategory;
    const difficultyMatch = selectedDifficulty === "All" || stitch.difficulty === selectedDifficulty;

    return nameMatch && categoryMatch && difficultyMatch;
  });

  return (
    <div className="space-y-6">
      {/* Academy Sub-nav & Hero bar */}
      <div className="bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-orange-500/10 border border-amber-200/60 rounded-3xl p-6 sm:p-8">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-xs font-semibold uppercase tracking-wider mb-3">
            <BookOpen className="w-3.5 h-3.5" />
            Crochet Learning Academy
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Master the Craft: Visual Stitches & Reference
          </h2>
          <p className="text-slate-600 mt-2 text-sm sm:text-base leading-relaxed">
            Step-by-step illustrated stitch guides, universal {terminology} terminology breakdowns, yarn weight charts, and instant troubleshooting for common mistakes.
          </p>
        </div>

        {/* Learning Hub Tabs */}
        <div className="flex flex-wrap gap-2 mt-6 border-b border-amber-200/50 pb-2">
          <button
            id="tab-stitches"
            onClick={() => setActiveTab("stitches")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
              activeTab === "stitches"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-white text-slate-700 hover:bg-amber-50 border border-slate-200"
            }`}
          >
            🪡 Stitch Dictionary & Visualizer
          </button>
          <button
            id="tab-chart-studio"
            onClick={() => setActiveTab("chartStudio")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all inline-flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "chartStudio"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-white text-slate-700 hover:bg-amber-50 border border-slate-200"
            }`}
          >
            <Grid2X2 className="w-4 h-4" />
            <span>Symbol Chart Generator</span>
          </button>
          <button
            id="tab-terms"
            onClick={() => setActiveTab("terms")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
              activeTab === "terms"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-white text-slate-700 hover:bg-amber-50 border border-slate-200"
            }`}
          >
            🔄 US vs UK Terminology Translator
          </button>
          <button
            id="tab-yarn"
            onClick={() => setActiveTab("yarnWeights")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              activeTab === "yarnWeights"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-white text-slate-700 hover:bg-amber-50 border border-slate-200"
            }`}
          >
            🧶 Yarn Weight & Gauge Standards
          </button>
          <button
            id="tab-hooks"
            onClick={() => setActiveTab("hooks")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              activeTab === "hooks"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-white text-slate-700 hover:bg-amber-50 border border-slate-200"
            }`}
          >
            📏 Hook Size Conversion
          </button>
          <button
            id="tab-faq"
            onClick={() => setActiveTab("faq")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              activeTab === "faq"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-white text-slate-700 hover:bg-amber-50 border border-slate-200"
            }`}
          >
            💡 Troubleshooting & FAQs
          </button>
        </div>
      </div>

      {/* STITCHES TAB */}
      {activeTab === "stitches" && (
        <div className="space-y-6">
          {/* Controls: Search & Category Chips */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="stitch-search-input"
                  type="text"
                  placeholder="Search stitches by name (e.g. Single Crochet, Magic Ring, Bobble)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>

              {/* Difficulty selector */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">Level:</span>
                <select
                  id="difficulty-filter"
                  value={selectedDifficulty}
                  onChange={(e) => setSelectedDifficulty(e.target.value)}
                  className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {difficulties.map((diff) => (
                    <option key={diff} value={diff}>
                      {diff}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Category tags */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              <span className="text-slate-400 font-medium mr-1">Category:</span>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-full font-medium whitespace-nowrap transition-colors ${
                    selectedCategory === cat
                      ? "bg-amber-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Stitches List */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Stitch Cards Column */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  {filteredStitches.length} Stitches Available
                </span>
                <span className="text-xs text-amber-700 font-medium">Showing in {terminology} Terms</span>
              </div>

              {filteredStitches.map((stitch) => {
                const isSelected = expandedStitchId === stitch.id;
                const displayName = terminology === "UK" ? stitch.nameUK : stitch.nameUS;
                const displayAbbr = terminology === "UK" ? stitch.abbrUK : stitch.abbrUS;

                return (
                  <div
                    key={stitch.id}
                    id={`stitch-card-${stitch.id}`}
                    onClick={() => setExpandedStitchId(stitch.id)}
                    className={`cursor-pointer border rounded-2xl p-4 transition-all ${
                      isSelected
                        ? "bg-amber-50/90 border-amber-400 shadow-sm ring-2 ring-amber-300/40"
                        : "bg-white border-slate-200 hover:border-amber-300 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white border border-amber-300 flex items-center justify-center shrink-0">
                          <CrochetSymbolIcon
                            type={mapStitchGuideToSymbol(stitch)}
                            size={26}
                            color="#92400E"
                          />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                            {displayName}
                            <span className="text-xs font-mono font-bold px-2 py-0.5 bg-slate-200 text-slate-700 rounded-md">
                              {displayAbbr}
                            </span>
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md">
                              {stitch.category}
                            </span>
                            <span
                              className={`text-xs px-2 py-0.5 rounded-md font-medium ${
                                stitch.difficulty === "Beginner"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : stitch.difficulty === "Easy"
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {stitch.difficulty}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-slate-400">
                        {isSelected ? <ChevronUp className="w-5 h-5 text-amber-600" /> : <ChevronDown className="w-5 h-5" />}
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                      {stitch.description}
                    </p>
                  </div>
                );
              })}

              {filteredStitches.length === 0 && (
                <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-300 p-6">
                  <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-700">No stitches match your search</p>
                  <p className="text-xs text-slate-500 mt-1">Try changing the category or search terms.</p>
                </div>
              )}
            </div>

            {/* Expanded Detailed Interactive Visualizer Column */}
            <div className="lg:col-span-7">
              {(() => {
                const currentStitch = STITCH_GUIDES.find((s) => s.id === expandedStitchId) || STITCH_GUIDES[0];
                const displayName = terminology === "UK" ? currentStitch.nameUK : currentStitch.nameUS;

                return (
                  <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 shadow-xs sticky top-24 space-y-6">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-amber-700">
                          <Sparkles className="w-4 h-4" />
                          Interactive Masterclass
                        </div>
                        <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
                          {displayName} ({terminology === "UK" ? currentStitch.abbrUK : currentStitch.abbrUS})
                        </h3>
                      </div>

                      {onAskDoctor && (
                        <button
                          onClick={() =>
                            onAskDoctor(
                              `I am practicing the ${displayName} (${currentStitch.abbrUS}). Can you give me tips on perfect tension and avoiding mistakes?`
                            )
                          }
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-300 rounded-xl text-xs font-semibold transition-colors"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          Ask AI Tutor
                        </button>
                      )}
                    </div>

                    {/* Interactive Diagram Component */}
                    <StitchDiagramVisualizer stitch={currentStitch} terminology={terminology} />

                    {/* Best used for & Pro tips */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-2xl p-4">
                        <div className="flex items-center gap-1.5 font-bold text-emerald-900 mb-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          Ideal Projects & Uses
                        </div>
                        <ul className="space-y-1.5 text-emerald-800">
                          {currentStitch.bestUsedFor.map((item, idx) => (
                            <li key={idx} className="flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="bg-rose-50/70 border border-rose-200/70 rounded-2xl p-4">
                        <div className="flex items-center gap-1.5 font-bold text-rose-900 mb-2">
                          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                          Common Pitfalls to Avoid
                        </div>
                        <ul className="space-y-1.5 text-rose-800">
                          {currentStitch.commonMistakes.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0 mt-1" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* SYMBOL CHART GENERATOR STUDIO TAB */}
      {activeTab === "chartStudio" && (
        <div className="space-y-6">
          {/* Two-zone Educational Sandbox: Left/Top Interactive Chart Stage + Right/Bottom Builder Deck */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Interactive Chart Stage */}
            <div className="xl:col-span-7 space-y-4">
              <CrochetSymbolChart
                chart={generatedStudioChart}
                terminology={terminology}
                layoutOverride={chartLayoutMode}
                onChangeLayoutOverride={setChartLayoutMode}
              />
            </div>

            {/* Pattern-to-Chart Control & Builder Deck */}
            <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Written Pattern to Symbol Chart
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Type written {terminology} instructions or tap stitches below to draw a live CYC chart.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleLoadPreset(selectedPresetId)}
                  className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                  title="Reset to current preset"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              {/* Showcase Presets */}
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                  Sample Motifs & Swatches
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {CHART_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleLoadPreset(preset.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                        selectedPresetId === preset.id
                          ? "bg-amber-600 text-white border-amber-600"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:border-amber-300 hover:bg-amber-50/60"
                      }`}
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chart Title */}
              <div className="space-y-1">
                <label
                  htmlFor="studio-chart-title"
                  className="text-xs font-bold uppercase tracking-wider text-slate-500 block"
                >
                  Chart Title
                </label>
                <input
                  id="studio-chart-title"
                  type="text"
                  value={chartTitle}
                  onChange={(e) => setChartTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  placeholder="My Custom Stitch Chart"
                />
              </div>

              {/* Clickable CYC Symbol Palette */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Quick Insert Stitch ({terminology})
                  </span>
                  <span className="text-2xs text-slate-400">Appends to last line</span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-7 xl:grid-cols-4 gap-1.5">
                  {PALETTE_SYMBOLS.map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() =>
                        handleAppendSymbolToken(
                          terminology === "UK" ? item.insertUK : item.insertUS
                        )
                      }
                      className="flex flex-col items-center justify-center p-1.5 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-400 transition-colors group"
                      title={`Insert ${getSymbolDisplayName(item.type, terminology)}`}
                    >
                      <CrochetSymbolIcon type={item.type} size={20} color="#1E293B" />
                      <span className="text-2xs font-mono font-bold text-slate-700 group-hover:text-amber-900 mt-0.5 truncate max-w-full">
                        {getSymbolDisplayAbbr(item.type, terminology)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Written Pattern Textarea */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="studio-pattern-textarea"
                    className="text-xs font-bold uppercase tracking-wider text-slate-500"
                  >
                    Written Rows / Rounds
                  </label>
                  <button
                    type="button"
                    onClick={handleAddNewChartRow}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:text-amber-950"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Row / Rnd
                  </button>
                </div>
                <textarea
                  id="studio-pattern-textarea"
                  rows={6}
                  value={customPatternText}
                  onChange={(e) => setCustomPatternText(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white resize-y"
                  placeholder="Rnd 1: 6 sc into MR (6 sts)&#10;Rnd 2: inc in every st around (12 sts)&#10;Rnd 3: (1 sc, inc) x 6 (18 sts)"
                />
                <p className="text-2xs text-slate-500">
                  Supports repeats like <span className="font-mono text-slate-700">(2 sc, inc) x 6</span>, granny corners{" "}
                  <span className="font-mono text-slate-700">*(3 dc, ch 2, 3 dc) in corner*</span>, BLO, FPDC/BPDC, and foundation chains.
                </p>
              </div>
            </div>
          </div>

          {/* Complete Craft Yarn Council International Symbol Key Reference */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  International CYC Crochet Symbol Library
                </h3>
                <p className="text-sm text-slate-600 mt-1">
                  Universal visual stitch symbols transcend language barriers—whether a chart is Japanese, Russian, US, or UK, the drawn stitch shape is identical.
                </p>
              </div>
              <span className="text-xs font-semibold text-amber-800 tabular-nums whitespace-nowrap">
                {SYMBOL_LIST_ORDERED.length} Standard Symbols · Showing {terminology} First
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {SYMBOL_LIST_ORDERED.map((sym) => {
                const primaryName = terminology === "UK" ? sym.nameUK : sym.nameUS;
                const primaryAbbr = terminology === "UK" ? sym.abbrUK : sym.abbrUS;
                const altLabel =
                  terminology === "UK"
                    ? `US: ${sym.nameUS} (${sym.abbrUS})`
                    : `UK: ${sym.nameUK} (${sym.abbrUK})`;

                return (
                  <div
                    key={sym.type}
                    className="flex items-start gap-3.5 p-3.5 rounded-2xl border border-slate-200 hover:border-amber-300 bg-slate-50/40 hover:bg-amber-50/30 transition-colors"
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#FDFBF7] border border-slate-200 flex items-center justify-center shrink-0">
                      <CrochetSymbolIcon type={sym.type} size={32} color="#1E293B" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm truncate">
                          {primaryName}
                        </span>
                        <span className="text-xs font-mono font-bold text-amber-800 shrink-0">
                          {primaryAbbr}
                        </span>
                      </div>
                      <div className="text-2xs text-slate-500 mt-0.5">
                        {sym.category} · {altLabel}
                      </div>
                      <p className="text-xs text-slate-600 mt-1.5 leading-snug">
                        {sym.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* US VS UK TERMS TAB */}
      {activeTab === "terms" && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
          <div className="max-w-2xl">
            <h3 className="text-xl font-bold text-slate-900">US vs UK Crochet Terminology Matrix</h3>
            <p className="text-sm text-slate-600 mt-1">
              One of the most common causes of sizing errors is confusing US and UK stitches. Notice how the universal CYC diagram symbol stays identical across both systems!
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                  <th className="py-3.5 px-4 font-bold">CYC Symbol</th>
                  <th className="py-3.5 px-4 font-bold text-amber-800 bg-amber-50/50">US Term & Abbreviation</th>
                  <th className="py-3.5 px-4 font-bold text-blue-800 bg-blue-50/50">UK / Commonwealth Term</th>
                  <th className="py-3.5 px-4 font-bold">Physical Action / Loop Height</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="hover:bg-slate-50/80">
                  <td className="py-3 px-4">
                    <CrochetSymbolIcon type="slst" size={24} color="#334155" />
                  </td>
                  <td className="py-3 px-4 font-semibold text-amber-900 bg-amber-50/30">Slip Stitch (sl st)</td>
                  <td className="py-3 px-4 font-semibold text-blue-900 bg-blue-50/30">Slip Stitch (ss / sl st)</td>
                  <td className="py-3 px-4 text-xs text-slate-600">Zero height, pull through in 1 motion</td>
                </tr>
                <tr className="hover:bg-slate-50/80">
                  <td className="py-3 px-4">
                    <CrochetSymbolIcon type="ch" size={24} color="#334155" />
                  </td>
                  <td className="py-3 px-4 font-semibold text-amber-900 bg-amber-50/30">Chain (ch)</td>
                  <td className="py-3 px-4 font-semibold text-blue-900 bg-blue-50/30">Chain (ch)</td>
                  <td className="py-3 px-4 text-xs text-slate-600">Air loops foundation</td>
                </tr>
                <tr className="hover:bg-amber-100/40 bg-amber-50/20">
                  <td className="py-3 px-4">
                    <CrochetSymbolIcon type="sc" size={24} color="#B45309" />
                  </td>
                  <td className="py-3 px-4 font-bold text-amber-900 bg-amber-100/40">Single Crochet (sc)</td>
                  <td className="py-3 px-4 font-bold text-blue-900 bg-blue-100/40">Double Crochet (dc)</td>
                  <td className="py-3 px-4 text-xs text-slate-700">Insert, YO pull up loop, YO pull through 2</td>
                </tr>
                <tr className="hover:bg-slate-50/80">
                  <td className="py-3 px-4">
                    <CrochetSymbolIcon type="hdc" size={24} color="#334155" />
                  </td>
                  <td className="py-3 px-4 font-semibold text-amber-900 bg-amber-50/30">Half Double Crochet (hdc)</td>
                  <td className="py-3 px-4 font-semibold text-blue-900 bg-blue-50/30">Half Treble Crochet (htr)</td>
                  <td className="py-3 px-4 text-xs text-slate-600">YO first, insert, pull up, YO pull through all 3</td>
                </tr>
                <tr className="hover:bg-amber-100/40 bg-amber-50/20">
                  <td className="py-3 px-4">
                    <CrochetSymbolIcon type="dc" size={24} color="#B45309" />
                  </td>
                  <td className="py-3 px-4 font-bold text-amber-900 bg-amber-100/40">Double Crochet (dc)</td>
                  <td className="py-3 px-4 font-bold text-blue-900 bg-blue-100/40">Treble Crochet (tr)</td>
                  <td className="py-3 px-4 text-xs text-slate-700">YO, insert, (YO pull through 2) twice</td>
                </tr>
                <tr className="hover:bg-slate-50/80">
                  <td className="py-3 px-4">
                    <CrochetSymbolIcon type="tr" size={24} color="#334155" />
                  </td>
                  <td className="py-3 px-4 font-semibold text-amber-900 bg-amber-50/30">Treble / Triple (tr)</td>
                  <td className="py-3 px-4 font-semibold text-blue-900 bg-blue-50/30">Double Treble (dtr)</td>
                  <td className="py-3 px-4 text-xs text-slate-600">YO 2 times, (YO pull through 2) three times</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* YARN WEIGHTS TAB */}
      {activeTab === "yarnWeights" && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Standard Yarn Weight System & Hook Matcher</h3>
            <p className="text-sm text-slate-600 mt-1">
              From delicate lace to jumbo arm-crochet roving, here is the official Craft Yarn Council weight standard.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {YARN_WEIGHTS.map((yarn) => (
              <div key={yarn.number} className="border border-slate-200 rounded-2xl p-4 sm:p-5 hover:border-amber-300 transition-colors">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-slate-900 text-white font-bold flex items-center justify-center text-sm shadow-xs">
                      {yarn.number}
                    </span>
                    <div>
                      <h4 className="font-bold text-slate-900 text-base">{yarn.standardName}</h4>
                      <p className="text-xs text-slate-500">{yarn.ukAusName}</p>
                    </div>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${yarn.colorBadge}`}>
                    {yarn.wpi}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs py-2 my-2 border-y border-slate-100">
                  <div>
                    <span className="text-slate-400 block font-medium">Recommended Hook:</span>
                    <span className="font-bold text-slate-800">{yarn.recommendedHookMm} ({yarn.recommendedHookUS})</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Standard Gauge (10cm):</span>
                    <span className="font-bold text-slate-800">{yarn.gauge10cm}</span>
                  </div>
                </div>

                <div className="text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">Best for:</span> {yarn.idealProjects.join(", ")}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* HOOK CONVERSION TAB */}
      {activeTab === "hooks" && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Crochet Hook Size Conversion Chart</h3>
            <p className="text-sm text-slate-600 mt-1">
              Metric millimeter (mm) sizing is the most precise standard worldwide.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {HOOK_CONVERSION_TABLE.map((hook, idx) => (
              <div key={idx} className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-center hover:bg-amber-50/50 hover:border-amber-300 transition-colors">
                <div className="text-lg font-black text-amber-900">{hook.metric}</div>
                <div className="text-xs font-semibold text-slate-700 mt-0.5">US {hook.us}</div>
                <div className="text-xs text-slate-400 mt-1">{hook.type}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FAQ & TROUBLESHOOTING TAB */}
      {activeTab === "faq" && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h3 className="text-xl font-bold text-slate-900">Common Beginner Mistakes & Solutions</h3>
              <p className="text-sm text-slate-600 mt-1">
                Quick diagnostic fixes for tension, trapezoid blankets, and curling circles.
              </p>
            </div>

            {onAskDoctor && (
              <button
                onClick={() => onAskDoctor("I have an unusual problem with my crochet project. Can you diagnose it?")}
                className="px-4 py-2 bg-amber-600 text-white rounded-xl text-xs font-semibold hover:bg-amber-700 transition-colors"
              >
                Ask Custom Question
              </button>
            )}
          </div>

          <div className="space-y-4">
            {CROCHET_FAQS.map((faq, idx) => (
              <div key={idx} className="border border-slate-200 rounded-2xl p-5 hover:border-amber-300 transition-colors">
                <h4 className="font-bold text-slate-900 text-base flex items-start gap-2">
                  <span className="text-amber-600 font-black">Q:</span>
                  <span>{faq.q}</span>
                </h4>
                <p className="text-sm text-slate-600 mt-2 pl-6 leading-relaxed bg-amber-50/40 p-3 rounded-xl border border-amber-100">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
