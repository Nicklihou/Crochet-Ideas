import React, { useState } from "react";
import { Calculator, Palette, Layers, Scale, RotateCcw, Shuffle, Sparkles, Plus, Minus, Volume2, VolumeX } from "lucide-react";

export const CrochetCalculators: React.FC = () => {
  const [activeTool, setActiveTool] = useState<"granny" | "blanket" | "gauge" | "counter">("granny");

  // --- 1. GRANNY SQUARE PALETTE DESIGNER STATE ---
  const PRESET_PALETTES = [
    { name: "Sunflower Joy", colors: ["#78350f", "#f59e0b", "#059669", "#fef3c7"] },
    { name: "Cottagecore Moss", colors: ["#d97706", "#84cc16", "#15803d", "#f8fafc"] },
    { name: "Sunset Horizon", colors: ["#831843", "#db2777", "#f97316", "#fef08a"] },
    { name: "Ocean Breeze", colors: ["#082f49", "#0284c7", "#38bdf8", "#f0fdf4"] },
    { name: "Dusty Lavender", colors: ["#581c87", "#9333ea", "#c084fc", "#faf5ff"] },
    { name: "Earthy Neutrals", colors: ["#292524", "#78716c", "#d6d3d1", "#fafaf9"] },
  ];

  const [currentPalette, setCurrentPalette] = useState<string[]>(PRESET_PALETTES[0].colors);
  const [gridLayout, setGridLayout] = useState<"single" | "3x3" | "4x4">("3x3");

  const randomizePalette = () => {
    const randomHex = () =>
      "#" + Math.floor(Math.random() * 16777215).toString(16).padStart(6, "0");
    setCurrentPalette([randomHex(), randomHex(), randomHex(), randomHex()]);
  };

  // --- 2. BLANKET & YARDAGE CALCULATOR STATE ---
  const BLANKET_SIZES: { [key: string]: { name: string; w: number; l: number } } = {
    lovey: { name: "Lovey / Security (12 x 12 in)", w: 12, l: 12 },
    baby: { name: "Baby / Stroller (30 x 36 in)", w: 30, l: 36 },
    crib: { name: "Crib (36 x 52 in)", w: 36, l: 52 },
    lapghan: { name: "Lapghan / Wheelchair (40 x 50 in)", w: 40, l: 50 },
    throw: { name: "Standard Living Room Throw (50 x 60 in)", w: 50, l: 60 },
    twin: { name: "Twin Bed (66 x 90 in)", w: 66, l: 90 },
    queen: { name: "Full / Queen (90 x 90 in)", w: 90, l: 90 },
    king: { name: "King Size (108 x 90 in)", w: 108, l: 90 },
  };

  const [selectedBlanketSize, setSelectedBlanketSize] = useState("throw");
  const [customWidth, setCustomWidth] = useState(50);
  const [customLength, setCustomLength] = useState(60);
  const [isCustomDimensions, setIsCustomDimensions] = useState(false);
  const [stitchFactor, setStitchFactor] = useState(1.0); // 0.85 for DC, 1.0 for SC, 1.25 for Waffle, 0.9 for Granny
  const [yarnWeightType, setYarnWeightType] = useState<"worsted" | "bulky" | "dk" | "superBulky">("worsted");

  // Calculations for blanket yardage
  const targetW = isCustomDimensions ? customWidth : BLANKET_SIZES[selectedBlanketSize].w;
  const targetL = isCustomDimensions ? customLength : BLANKET_SIZES[selectedBlanketSize].l;
  const squareInches = targetW * targetL;

  // Base yardage per square inch by yarn weight
  const yardagePerSqInch: { [key: string]: number } = {
    dk: 0.8,
    worsted: 0.65,
    bulky: 0.45,
    superBulky: 0.3,
  };

  const estimatedYards = Math.round(squareInches * (yardagePerSqInch[yarnWeightType] || 0.65) * stitchFactor);
  const estimatedMeters = Math.round(estimatedYards * 0.9144);
  const typicalSkeinYards = yarnWeightType === "worsted" ? 200 : yarnWeightType === "dk" ? 250 : 110;
  const estimatedSkeins = Math.ceil(estimatedYards / typicalSkeinYards);

  // Starting chain estimate (for worsted = 3.5 sts/inch, dk = 4.5, bulky = 2.5)
  const stsPerInch: { [key: string]: number } = {
    dk: 4.5,
    worsted: 3.5,
    bulky: 2.5,
    superBulky: 1.8,
  };
  const estimatedStartingChains = Math.round(targetW * (stsPerInch[yarnWeightType] || 3.5));

  // --- 3. GAUGE CALCULATOR STATE ---
  const [patternGaugeSts, setPatternGaugeSts] = useState(16); // 16 sts per 4 in
  const [patternGaugeRows, setPatternGaugeRows] = useState(18); // 18 rows per 4 in
  const [myGaugeSts, setMyGaugeSts] = useState(18);
  const [myGaugeRows, setMyGaugeRows] = useState(20);

  const gaugeWidthDiffPct = Math.round(((myGaugeSts - patternGaugeSts) / patternGaugeSts) * 100);
  const gaugeRowDiffPct = Math.round(((myGaugeRows - patternGaugeRows) / patternGaugeRows) * 100);

  // --- 4. STANDALONE UNIVERSAL COUNTER STATE ---
  const [counters, setCounters] = useState([
    { id: "c1", name: "Body Rows", count: 14 },
    { id: "c2", name: "Sleeve Repeat", count: 4 },
  ]);

  const updateCounter = (id: string, delta: number) => {
    setCounters((prev) =>
      prev.map((c) => (c.id === id ? { ...c, count: Math.max(0, c.count + delta) } : c))
    );
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Calculators Header */}
      <div className="bg-gradient-to-r from-orange-500/10 via-amber-500/10 to-yellow-500/10 border border-orange-200/60 rounded-3xl p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-orange-100 text-orange-900 rounded-full text-xs font-semibold uppercase tracking-wider mb-3">
          <Calculator className="w-3.5 h-3.5 text-orange-700" />
          Interactive Crochet Tools & Calculators
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Visual Planners, Yarn Math & Swatch Calculators
        </h2>
        <p className="text-slate-600 mt-2 text-sm sm:text-base leading-relaxed">
          Design granny square colorways, calculate blanket yardage and skeins, adjust gauge swatches, or use the multi-row counter.
        </p>

        {/* Tools Sub-tabs */}
        <div className="flex flex-wrap gap-2 mt-6 border-b border-orange-200/50 pb-2">
          <button
            onClick={() => setActiveTool("granny")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeTool === "granny"
                ? "bg-orange-600 text-white shadow-xs"
                : "bg-white text-slate-700 hover:bg-orange-50 border border-slate-200"
            }`}
          >
            🎨 Granny Square Color Planner
          </button>
          <button
            onClick={() => setActiveTool("blanket")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeTool === "blanket"
                ? "bg-orange-600 text-white shadow-xs"
                : "bg-white text-slate-700 hover:bg-orange-50 border border-slate-200"
            }`}
          >
            🧶 Blanket Size & Yardage Calculator
          </button>
          <button
            onClick={() => setActiveTool("gauge")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeTool === "gauge"
                ? "bg-orange-600 text-white shadow-xs"
                : "bg-white text-slate-700 hover:bg-orange-50 border border-slate-200"
            }`}
          >
            📏 Gauge Swatch Adjuster
          </button>
          <button
            onClick={() => setActiveTool("counter")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeTool === "counter"
                ? "bg-orange-600 text-white shadow-xs"
                : "bg-white text-slate-700 hover:bg-orange-50 border border-slate-200"
            }`}
          >
            ⏱️ Universal Multi-Counter
          </button>
        </div>
      </div>

      {/* 1. GRANNY SQUARE PALETTE PLANNER */}
      {activeTool === "granny" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Granny Square Colorway Visualizer</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Customize the colors of each concentric round and see how your blanket motif looks live.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={randomizePalette}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-xl text-xs font-bold transition-colors"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  Randomize Palette
                </button>
              </div>
            </div>

            {/* Presets */}
            <div>
              <span className="text-xs font-bold text-slate-500 block mb-2">Color Story Presets:</span>
              <div className="flex flex-wrap gap-2">
                {PRESET_PALETTES.map((preset, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentPalette(preset.colors)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-700 transition-colors"
                  >
                    <div className="flex -space-x-1">
                      {preset.colors.map((col, cIdx) => (
                        <div
                          key={cIdx}
                          className="w-3.5 h-3.5 rounded-full border border-white shadow-2xs"
                          style={{ backgroundColor: col }}
                        />
                      ))}
                    </div>
                    <span className="font-medium">{preset.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Color Pickers per Round */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
              {["Round 1 (Center)", "Round 2 (Inner)", "Round 3 (Outer)", "Round 4 (Border)"].map((label, idx) => (
                <div key={idx} className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">{label}</label>
                  <div className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200">
                    <input
                      type="color"
                      value={currentPalette[idx] || "#ffffff"}
                      onChange={(e) => {
                        const next = [...currentPalette];
                        next[idx] = e.target.value;
                        setCurrentPalette(next);
                      }}
                      className="w-8 h-8 rounded-lg cursor-pointer border-0 p-0"
                    />
                    <input
                      type="text"
                      value={currentPalette[idx] || ""}
                      onChange={(e) => {
                        const next = [...currentPalette];
                        next[idx] = e.target.value;
                        setCurrentPalette(next);
                      }}
                      className="w-full text-xs font-mono font-bold uppercase text-slate-700 focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Canvas Layout Controls */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">Preview Grid Layout:</span>
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                <button
                  onClick={() => setGridLayout("single")}
                  className={`px-3 py-1 rounded-lg transition-colors ${
                    gridLayout === "single" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600"
                  }`}
                >
                  Single Motif
                </button>
                <button
                  onClick={() => setGridLayout("3x3")}
                  className={`px-3 py-1 rounded-lg transition-colors ${
                    gridLayout === "3x3" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600"
                  }`}
                >
                  3x3 Layout
                </button>
                <button
                  onClick={() => setGridLayout("4x4")}
                  className={`px-3 py-1 rounded-lg transition-colors ${
                    gridLayout === "4x4" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600"
                  }`}
                >
                  4x4 Blanket
                </button>
              </div>
            </div>

            {/* Vector Render of the Granny Square */}
            <div className="bg-slate-950 rounded-3xl p-6 sm:p-10 flex items-center justify-center min-h-[320px] shadow-inner overflow-hidden">
              {gridLayout === "single" ? (
                <div className="w-56 h-56 transition-all">
                  <svg viewBox="0 0 160 160" className="w-full h-full drop-shadow-xl">
                    {/* Round 4 (Border) */}
                    <rect x="10" y="10" width="140" height="140" rx="14" fill={currentPalette[3]} />
                    {/* Round 3 (Outer Petals) */}
                    <rect x="26" y="26" width="108" height="108" rx="10" fill={currentPalette[2]} />
                    {/* Round 2 (Inner Petals) */}
                    <circle cx="80" cy="80" r="38" fill={currentPalette[1]} />
                    {/* Round 1 (Center) */}
                    <circle cx="80" cy="80" r="18" fill={currentPalette[0]} />
                    {/* Granny Cluster lines */}
                    <path
                      d="M 80,10 L 80,150 M 10,80 L 150,80"
                      stroke="#ffffff"
                      strokeWidth="2"
                      opacity="0.15"
                      strokeDasharray="4 4"
                    />
                  </svg>
                </div>
              ) : (
                <div
                  className={`grid gap-2.5 ${
                    gridLayout === "3x3" ? "grid-cols-3 w-72 sm:w-80" : "grid-cols-4 w-80 sm:w-96"
                  }`}
                >
                  {Array.from({ length: gridLayout === "3x3" ? 9 : 16 }).map((_, i) => (
                    <div key={i} className="aspect-square">
                      <svg viewBox="0 0 160 160" className="w-full h-full drop-shadow-sm">
                        <rect x="10" y="10" width="140" height="140" rx="14" fill={currentPalette[3]} />
                        <rect x="26" y="26" width="108" height="108" rx="10" fill={currentPalette[2]} />
                        <circle cx="80" cy="80" r="38" fill={currentPalette[1]} />
                        <circle cx="80" cy="80" r="18" fill={currentPalette[0]} />
                      </svg>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. BLANKET & YARDAGE CALCULATOR */}
      {activeTool === "blanket" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <h3 className="text-xl font-bold text-slate-900">Blanket Size & Yarn Yardage Calculator</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Standard Blanket Size</label>
                <select
                  disabled={isCustomDimensions}
                  value={selectedBlanketSize}
                  onChange={(e) => setSelectedBlanketSize(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {Object.entries(BLANKET_SIZES).map(([key, val]) => (
                    <option key={key} value={key}>
                      {val.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Yarn Weight</label>
                <select
                  value={yarnWeightType}
                  onChange={(e) => setYarnWeightType(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="dk">Light / DK (Weight 3)</option>
                  <option value="worsted">Medium / Worsted / Aran (Weight 4)</option>
                  <option value="bulky">Bulky / Chunky (Weight 5)</option>
                  <option value="superBulky">Super Bulky (Weight 6)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Stitch Type Factor</label>
                <select
                  value={stitchFactor}
                  onChange={(e) => setStitchFactor(parseFloat(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value={0.85}>Double Crochet / Open Mesh (-15% yarn)</option>
                  <option value={1.0}>Single / Half Double Crochet (Standard)</option>
                  <option value={0.9}>Classic Granny Square Cluster (-10% yarn)</option>
                  <option value={1.25}>Waffle Stitch / Thermal Ribbing (+25% yarn)</option>
                  <option value={1.35}>Bobbles / Popcorn Texture (+35% yarn)</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-6">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isCustomDimensions}
                    onChange={(e) => setIsCustomDimensions(e.target.checked)}
                    className="rounded text-amber-600 focus:ring-amber-500"
                  />
                  <span>Use Custom Dimensions (Inches)</span>
                </label>
              </div>
            </div>

            {isCustomDimensions && (
              <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Target Width (inches)</label>
                  <input
                    type="number"
                    value={customWidth}
                    onChange={(e) => setCustomWidth(parseInt(e.target.value) || 10)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Target Length (inches)</label>
                  <input
                    type="number"
                    value={customLength}
                    onChange={(e) => setCustomLength(parseInt(e.target.value) || 10)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800"
                  />
                </div>
              </div>
            )}

            {/* Calculations Result Output */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
              <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-5 text-center">
                <span className="text-xs text-amber-800 font-bold block mb-1">Total Estimated Yardage</span>
                <span className="text-3xl font-black text-amber-950">{estimatedYards}</span>
                <span className="text-xs text-amber-700 block mt-0.5">Yards (~{estimatedMeters} meters)</span>
              </div>

              <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-5 text-center">
                <span className="text-xs text-emerald-800 font-bold block mb-1">Estimated 100g Skeins Needed</span>
                <span className="text-3xl font-black text-emerald-950">{estimatedSkeins}</span>
                <span className="text-xs text-emerald-700 block mt-0.5">Skeins (Buy +1 extra for safety)</span>
              </div>

              <div className="bg-blue-50/80 border border-blue-200 rounded-2xl p-5 text-center">
                <span className="text-xs text-blue-800 font-bold block mb-1">Est. Starting Foundation Chains</span>
                <span className="text-3xl font-black text-blue-950">~{estimatedStartingChains}</span>
                <span className="text-xs text-blue-700 block mt-0.5">Chains for {targetW}" width</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. GAUGE SWATCH ADJUSTER */}
      {activeTool === "gauge" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <h3 className="text-xl font-bold text-slate-900">Gauge Swatch Adjuster & Hook Calibrator</h3>
            <p className="text-xs text-slate-500">
              Compare the pattern's requested 4" x 4" (10cm) gauge with your actual test swatch to ensure your garment fits perfectly.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Pattern Gauge */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
                <h4 className="font-bold text-sm text-slate-900">Pattern Target Gauge (in 4" / 10cm)</h4>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Stitches across:</label>
                  <input
                    type="number"
                    value={patternGaugeSts}
                    onChange={(e) => setPatternGaugeSts(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Rows tall:</label>
                  <input
                    type="number"
                    value={patternGaugeRows}
                    onChange={(e) => setPatternGaugeRows(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
              </div>

              {/* My Swatch */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
                <h4 className="font-bold text-sm text-slate-900">Your Actual Swatch (in 4" / 10cm)</h4>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Stitches across:</label>
                  <input
                    type="number"
                    value={myGaugeSts}
                    onChange={(e) => setMyGaugeSts(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Rows tall:</label>
                  <input
                    type="number"
                    value={myGaugeRows}
                    onChange={(e) => setMyGaugeRows(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
              </div>
            </div>

            {/* Verdict */}
            <div className="p-5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-slate-800 space-y-2">
              <span className="font-bold text-amber-950 block text-sm">💡 Swatch Verdict & Recommendation:</span>
              {myGaugeSts > patternGaugeSts ? (
                <p>
                  You have <span className="font-bold text-amber-900">{myGaugeSts} stitches</span> in 4" (pattern asks for {patternGaugeSts}).
                  Your stitches are tighter/smaller than the designer's. Your finished project will turn out{" "}
                  <span className="font-bold text-rose-700">smaller</span> than intended.
                  <br />
                  <strong className="text-slate-900">Action:</strong> Switch to a{" "}
                  <strong className="text-amber-800">LARGER hook size (+0.5mm or +1.0mm)</strong> or loosen your tension.
                </p>
              ) : myGaugeSts < patternGaugeSts ? (
                <p>
                  You have <span className="font-bold text-amber-900">{myGaugeSts} stitches</span> in 4" (pattern asks for {patternGaugeSts}).
                  Your stitches are looser/larger. Your finished project will turn out{" "}
                  <span className="font-bold text-rose-700">larger</span> than intended and use more yarn.
                  <br />
                  <strong className="text-slate-900">Action:</strong> Switch to a{" "}
                  <strong className="text-amber-800">SMALLER hook size (-0.5mm)</strong>.
                </p>
              ) : (
                <p className="text-emerald-800 font-semibold">
                  🎉 Perfect Gauge Match! Your stitch count exactly matches the designer's gauge. Proceed with confidence!
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. UNIVERSAL MULTI-ROW COUNTER */}
      {activeTool === "counter" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-md space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-white">Standalone Universal Row Counter</h3>
              <button
                onClick={() =>
                  setCounters((prev) => [
                    ...prev,
                    { id: `c-${Date.now()}`, name: `Counter ${prev.length + 1}`, count: 0 },
                  ])
                }
                className="flex items-center gap-1 text-xs bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-1.5 rounded-xl transition-colors"
              >
                <Plus className="w-4 h-4" /> Add Counter
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {counters.map((c) => (
                <div key={c.id} className="bg-white/10 border border-white/15 rounded-2xl p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2">
                    <input
                      type="text"
                      value={c.name}
                      onChange={(e) => {
                        const name = e.target.value;
                        setCounters((prev) => prev.map((item) => (item.id === c.id ? { ...item, name } : item)));
                      }}
                      className="bg-transparent text-sm font-bold text-amber-300 focus:outline-none border-b border-transparent focus:border-amber-400"
                    />
                    {counters.length > 1 && (
                      <button
                        onClick={() => setCounters((prev) => prev.filter((item) => item.id !== c.id))}
                        className="text-white/40 hover:text-rose-400 text-xs"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <div className="text-center my-6">
                    <span className="text-5xl sm:text-6xl font-black font-mono text-white tracking-tight">
                      {c.count}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                    <button
                      onClick={() => updateCounter(c.id, -1)}
                      className="flex-1 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold flex items-center justify-center transition-colors"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setCounters((prev) => prev.map((item) => (item.id === c.id ? { ...item, count: 0 } : item)))}
                      className="px-3.5 py-2.5 bg-white/10 hover:bg-rose-500/30 text-white/70 hover:text-white rounded-xl transition-colors"
                      title="Reset"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => updateCounter(c.id, 1)}
                      className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl flex items-center justify-center transition-colors shadow-xs"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
