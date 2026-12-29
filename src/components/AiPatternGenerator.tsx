import React, { useState } from "react";
import { Sparkles, Loader2, Wand2, CheckCircle, ArrowRight, Sliders, AlertTriangle } from "lucide-react";
import { CrochetPattern, TerminologyType, SkillLevel } from "../types";

interface Props {
  terminology: TerminologyType;
  onPatternGenerated: (pattern: CrochetPattern) => void;
  onOpenPattern: (pattern: CrochetPattern) => void;
}

const INSPIRATION_PROMPTS = [
  "Cute Pastel Boba Milk Tea Keychain with smiling face and straw",
  "Chunky Waffle Ribbed Pocket Scarf with 6mm hook and 200g wool",
  "Retro Daisy Hexagon Granny Square Cardigan layout with measurements",
  "Cozy Sleeping Fox Plush Amigurumi with curved tail",
  "Boho Sunburst Flower Coasters set of 4 with scalloped edge",
  "1-Hour Velvet Chenille Scrunchie & Headband bundle",
];

export const AiPatternGenerator: React.FC<Props> = ({
  terminology,
  onPatternGenerated,
  onOpenPattern,
}) => {
  const [prompt, setPrompt] = useState("");
  const [skillLevel, setSkillLevel] = useState<SkillLevel>("Beginner");
  const [yarnWeight, setYarnWeight] = useState("Worsted / Aran (Weight 4)");
  const [hookSize, setHookSize] = useState("Recommended by Designer");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedPattern, setGeneratedPattern] = useState<CrochetPattern | null>(null);

  const handleGenerate = async (targetPrompt?: string) => {
    const textToUse = targetPrompt || prompt;
    if (!textToUse.trim()) return;

    setLoading(true);
    setError(null);
    setGeneratedPattern(null);

    try {
      const res = await fetch("/api/generate-pattern", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: textToUse,
          skillLevel,
          yarnWeight,
          hookSize,
          languageTerms: terminology,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(data.error || "Failed to generate pattern.");
        return;
      }

      const patternWithMeta: CrochetPattern = {
        ...data.pattern,
        id: `ai-pattern-${Date.now()}`,
        category: data.pattern.category || "Accessories",
        terminology,
        isCustomAi: true,
        createdAt: Date.now(),
      };

      setGeneratedPattern(patternWithMeta);
      onPatternGenerated(patternWithMeta);
    } catch (err: any) {
      setError(err?.message || "Something went wrong while generating your pattern.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Studio Header */}
      <div className="bg-gradient-to-r from-purple-500/10 via-amber-500/10 to-rose-500/10 border border-purple-200/60 rounded-3xl p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-purple-100 text-purple-900 rounded-full text-xs font-semibold uppercase tracking-wider mb-3">
          <Sparkles className="w-3.5 h-3.5 text-purple-700" />
          AI Pattern Designer Studio
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Dream It, Crochet It with AI
        </h2>
        <p className="text-slate-600 mt-2 text-sm sm:text-base leading-relaxed">
          Describe any idea, amigurumi character, wearable garment, or decor piece. Our technical AI designer calculates stitch counts, gauge, round-by-round instructions, and assembly steps in {terminology} terms.
        </p>
      </div>

      {/* Main Input Form */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            What would you like to crochet?
          </label>
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. A cute strawberry cow amigurumi with small horns and a pink snout using soft plush yarn..."
            className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white resize-y"
          />
        </div>

        {/* Quick Inspiration Chips */}
        <div>
          <span className="text-xs font-bold text-slate-400 block mb-2">Popular ideas to try:</span>
          <div className="flex flex-wrap gap-2">
            {INSPIRATION_PROMPTS.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setPrompt(p);
                  handleGenerate(p);
                }}
                className="text-xs px-3 py-1.5 bg-slate-100 hover:bg-amber-100 hover:text-amber-900 text-slate-700 rounded-xl transition-colors text-left"
              >
                ✨ {p}
              </button>
            ))}
          </div>
        </div>

        {/* Advanced Options Toggle */}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
          >
            <Sliders className="w-3.5 h-3.5 text-amber-600" />
            <span>{showAdvanced ? "Hide Design Parameters" : "Customize Skill Level, Yarn & Hook"}</span>
          </button>

          {showAdvanced && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 p-4 bg-slate-50 border border-slate-200 rounded-2xl animate-in fade-in duration-200">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Skill Level</label>
                <select
                  value={skillLevel}
                  onChange={(e) => setSkillLevel(e.target.value as SkillLevel)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="Beginner">Beginner (Basic stitches)</option>
                  <option value="Easy">Easy (Simple shaping)</option>
                  <option value="Intermediate">Intermediate (Texture/complex)</option>
                  <option value="Advanced">Advanced (Intricate garment)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Yarn Weight</label>
                <select
                  value={yarnWeight}
                  onChange={(e) => setYarnWeight(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="Lace (Weight 0)">Lace (Weight 0)</option>
                  <option value="Fingering / Sock (Weight 1)">Fingering (Weight 1)</option>
                  <option value="Sport (Weight 2)">Sport (Weight 2)</option>
                  <option value="DK / Light Worsted (Weight 3)">DK (Weight 3)</option>
                  <option value="Worsted / Aran (Weight 4)">Worsted (Weight 4)</option>
                  <option value="Bulky / Chunky (Weight 5)">Bulky (Weight 5)</option>
                  <option value="Super Bulky / Chenille (Weight 6)">Super Bulky (Weight 6)</option>
                  <option value="Jumbo (Weight 7)">Jumbo (Weight 7)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Hook Size</label>
                <input
                  type="text"
                  value={hookSize}
                  onChange={(e) => setHookSize(e.target.value)}
                  placeholder="e.g. 4.5 mm / US 7"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>
          )}
        </div>

        {/* Generate Button */}
        <div className="pt-2">
          <button
            type="button"
            disabled={loading || !prompt.trim()}
            onClick={() => handleGenerate()}
            className="w-full py-4 bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600 hover:from-amber-700 hover:to-rose-700 text-white font-bold rounded-2xl text-sm sm:text-base flex items-center justify-center gap-2 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Designing Pattern & Calculating Stitches...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-5 h-5" />
                <span>Generate Step-by-Step Pattern</span>
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-xs text-rose-800">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Generation notice:</span> {error}
            </div>
          </div>
        )}
      </div>

      {/* Generated Pattern Preview Card */}
      {generatedPattern && (
        <div className="bg-white border-2 border-amber-400/80 rounded-3xl p-6 sm:p-8 shadow-lg space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-md">
                  ✨ AI Design Complete
                </span>
                <span className="text-xs font-bold px-2.5 py-0.5 bg-amber-100 text-amber-900 rounded-md">
                  {generatedPattern.difficulty}
                </span>
                <span className="text-xs font-medium px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md">
                  ⏱️ {generatedPattern.estimatedTime}
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                {generatedPattern.title}
              </h3>
              {generatedPattern.subtitle && (
                <p className="text-xs sm:text-sm text-slate-600">{generatedPattern.subtitle}</p>
              )}
            </div>

            <button
              onClick={() => onOpenPattern(generatedPattern)}
              className="flex items-center justify-center gap-2 px-5 py-3 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-2xl text-xs sm:text-sm transition-all shadow-xs shrink-0"
            >
              <span>Start Interactive Tracker</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Key Specs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-amber-50/50 border border-amber-200/60 rounded-2xl text-xs text-slate-800">
            <div>
              <span className="text-slate-400 block font-medium">Hook:</span>
              <span className="font-bold">{generatedPattern.hook}</span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Finished Size:</span>
              <span className="font-semibold">{generatedPattern.finishedSize || "Standard"}</span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Sections:</span>
              <span className="font-semibold">{generatedPattern.sections.length} Pattern Sections</span>
            </div>
          </div>

          {/* Materials snippet */}
          <div className="space-y-1.5 text-xs text-slate-700">
            <span className="font-bold text-slate-900 block">Yarn & Materials:</span>
            <ul className="list-disc pl-4 space-y-1 text-slate-600">
              {generatedPattern.materials.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </div>

          {/* Quick preview of sections */}
          <div className="space-y-3 pt-2">
            <span className="font-bold text-slate-900 text-xs block">Preview Steps:</span>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1 text-xs">
              {generatedPattern.sections.map((sec, i) => (
                <div key={i} className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="font-bold text-slate-800 block mb-1">{sec.sectionName}</span>
                  <div className="space-y-1 text-slate-600">
                    {sec.steps.slice(0, 3).map((st, j) => (
                      <div key={j} className="flex items-center gap-2">
                        <span className="font-mono font-bold text-amber-800">{st.stepNumber}:</span>
                        <span className="truncate">{st.instruction}</span>
                        {st.stitchCount && <span className="text-slate-400 text-2xs">({st.stitchCount})</span>}
                      </div>
                    ))}
                    {sec.steps.length > 3 && (
                      <p className="text-2xs text-slate-400 italic">+ {sec.steps.length - 3} more steps in interactive view...</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={() => onOpenPattern(generatedPattern)}
              className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <span>Open in Full Interactive Row-by-Row Tracker</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
