import React, { useState } from "react";
import { Sparkles, Loader2, Package, Check, ArrowRight, Wand2, Clock, AlertCircle } from "lucide-react";
import { StashIdea, StashMatchmakerResult, TerminologyType, CrochetPattern } from "../types";

interface Props {
  terminology: TerminologyType;
  onOpenPattern: (pattern: CrochetPattern) => void;
  onSavePattern: (pattern: CrochetPattern) => void;
}

export const StashMatchmaker: React.FC<Props> = ({
  terminology,
  onOpenPattern,
  onSavePattern,
}) => {
  const [yarnWeight, setYarnWeight] = useState("Worsted / Aran (Weight 4)");
  const [yardage, setYardage] = useState("1 skein (~100g / 180-200m)");
  const [color, setColor] = useState("Sage Green / Earthy");
  const [fiber, setFiber] = useState("100% Cotton or Acrylic");
  const [hookSize, setHookSize] = useState("5.0 mm (H-8)");
  const [skillLevel, setSkillLevel] = useState("Beginner to Intermediate");
  const [category, setCategory] = useState("Any (Quick gifts, decor, wearable, amigurumi)");

  const [loading, setLoading] = useState(false);
  const [patternLoadingId, setPatternLoadingId] = useState<string | null>(null);
  const [result, setResult] = useState<StashMatchmakerResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleMatchStash = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/stash-ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          yarnWeight,
          yardage,
          color,
          fiber,
          hookSize,
          skillLevel,
          projectCategory: category,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setError(json.error || "Failed to analyze stash.");
        return;
      }

      setResult(json.data);
    } catch (err: any) {
      setError(err?.message || "Something went wrong analyzing your yarn stash.");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateFullPatternForIdea = async (idea: StashIdea) => {
    setPatternLoadingId(idea.id);
    setError(null);
    try {
      const res = await fetch("/api/generate-pattern", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `${idea.promptForFullPattern || idea.title}: ${idea.description}. Tailored for ${yardage} of ${yarnWeight} yarn in ${color} (${fiber}).`,
          skillLevel: idea.difficulty,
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

      const pattern: CrochetPattern = {
        ...data.pattern,
        id: `stash-pattern-${Date.now()}`,
        category: (idea.category as any) || "Accessories",
        terminology,
        isCustomAi: true,
        createdAt: Date.now(),
      };

      onSavePattern(pattern);
      onOpenPattern(pattern);
    } catch (err: any) {
      setError(err?.message || "Failed to generate full pattern.");
    } finally {
      setPatternLoadingId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-500/10 via-amber-500/10 to-teal-500/10 border border-emerald-200/60 rounded-3xl p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-100 text-emerald-900 rounded-full text-xs font-semibold uppercase tracking-wider mb-3">
          <Package className="w-3.5 h-3.5 text-emerald-700" />
          Zero-Waste Yarn Stash Matchmaker
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          What Can I Make With My Stash?
        </h2>
        <p className="text-slate-600 mt-2 text-sm sm:text-base leading-relaxed">
          Tell us what random yarn skeins or leftover balls you have in your basket. Our smart stylist generates tailored project ideas calculated so you will never run out of yarn mid-project!
        </p>
      </div>

      {/* Input Stash Form */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
        <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
          <span>🧶</span> Your Available Yarn Inventory
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Yarn Weight / Ply</label>
            <select
              value={yarnWeight}
              onChange={(e) => setYarnWeight(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="Lace / Thread (Weight 0)">Lace / 2 Ply (Weight 0)</option>
              <option value="Fingering / Sock (Weight 1)">Fingering / 4 Ply (Weight 1)</option>
              <option value="Fine / Sport (Weight 2)">Fine / Sport / 5 Ply (Weight 2)</option>
              <option value="Light / DK (Weight 3)">Light / DK / 8 Ply (Weight 3)</option>
              <option value="Worsted / Aran (Weight 4)">Worsted / Aran / 10 Ply (Weight 4)</option>
              <option value="Bulky / Chunky (Weight 5)">Bulky / Chunky (Weight 5)</option>
              <option value="Super Bulky / Chenille (Weight 6)">Super Bulky / Plush (Weight 6)</option>
              <option value="Jumbo (Weight 7)">Jumbo (Weight 7)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Quantity / Skeins</label>
            <input
              type="text"
              value={yardage}
              onChange={(e) => setYardage(e.target.value)}
              placeholder="e.g. 1 skein (100g / 200m) or scrap ball"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Colorway</label>
            <input
              type="text"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="e.g. Mustard Yellow, Pastel Lilac, Mixed"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Fiber Type</label>
            <input
              type="text"
              value={fiber}
              onChange={(e) => setFiber(e.target.value)}
              placeholder="e.g. 100% Cotton, Acrylic, Wool blend, Velvet"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Available Hook Size</label>
            <input
              type="text"
              value={hookSize}
              onChange={(e) => setHookSize(e.target.value)}
              placeholder="e.g. 4.0 mm or 5.0 mm"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Preferred Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="Any">Any Category</option>
              <option value="Quick Gifts & Accessories">Quick Gifts & Accessories (1-2 hrs)</option>
              <option value="Amigurumi & Plushies">Amigurumi & Plushies</option>
              <option value="Home Decor & Kitchen">Home Decor & Kitchen</option>
              <option value="Wearables & Warmth">Wearables & Warmth</option>
            </select>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={handleMatchStash}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-sm flex items-center justify-center gap-2 shadow-md hover:shadow-lg disabled:opacity-50 transition-all"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Matching Stash & Estimating Yardage Usage...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Find Tailored Project Ideas</span>
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Notice:</span> {error}
            </div>
          </div>
        )}
      </div>

      {/* Results Container */}
      {result && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
          {/* Analysis callout */}
          <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-5 text-xs text-emerald-900 leading-relaxed">
            <span className="font-bold block mb-1">🧶 Stash Assessment:</span>
            {result.stashAnalysis}
          </div>

          {/* Ideas Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {result.ideas.map((idea, idx) => {
              const isGenLoading = patternLoadingId === idea.id;

              return (
                <div
                  key={idx}
                  className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between hover:border-emerald-300 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-bold px-2.5 py-1 bg-emerald-100 text-emerald-900 rounded-lg">
                        {idea.category}
                      </span>
                      <span className="text-xs font-bold px-2.5 py-1 bg-amber-100 text-amber-900 rounded-lg">
                        {idea.difficulty}
                      </span>
                    </div>

                    <h4 className="font-bold text-slate-900 text-lg leading-snug">{idea.title}</h4>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">{idea.description}</p>

                    <div className="grid grid-cols-2 gap-2 my-4 p-3 bg-slate-50 rounded-2xl text-xs">
                      <div>
                        <span className="text-slate-400 block">Est. Time:</span>
                        <span className="font-bold text-slate-800">{idea.estimatedHours}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Stash Used:</span>
                        <span className="font-bold text-emerald-700">{idea.yarnUsedPercentage}</span>
                      </div>
                    </div>

                    <div className="text-xs text-slate-700 bg-amber-50/50 p-2.5 rounded-xl border border-amber-200/60 mb-4">
                      <span className="font-bold text-amber-900 block mb-0.5">Why it fits your stash:</span>
                      {idea.whyItFitsStash}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <button
                      disabled={isGenLoading}
                      onClick={() => handleGenerateFullPatternForIdea(idea)}
                      className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                    >
                      {isGenLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Generating Step-by-Step Pattern...</span>
                        </>
                      ) : (
                        <>
                          <Wand2 className="w-3.5 h-3.5 text-amber-400" />
                          <span>Generate Full Pattern for This Idea</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
