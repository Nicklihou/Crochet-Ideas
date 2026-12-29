import React, { useState } from "react";
import {
  Plus,
  Scissors,
  Trash2,
  ArrowRight,
  CheckCircle2,
  Clock,
  Package,
  Palette,
  Sparkles,
  FileDown,
} from "lucide-react";
import { ActiveProject, YarnStashItem, CrochetPattern, TerminologyType } from "../types";
import { getPatternPreviewImage } from "../data/crochetKnowledge";

interface Props {
  projects: ActiveProject[];
  yarnStash: YarnStashItem[];
  terminology: TerminologyType;
  onResumeProject: (project: ActiveProject) => void;
  onExportProject?: (project: ActiveProject) => void;
  onDeleteProject: (projectId: string) => void;
  onAddStashItem: (item: YarnStashItem) => void;
  onDeleteStashItem: (itemId: string) => void;
  onNavigateToAi: () => void;
}

export const ProjectManager: React.FC<Props> = ({
  projects,
  yarnStash,
  terminology,
  onResumeProject,
  onExportProject,
  onDeleteProject,
  onAddStashItem,
  onDeleteStashItem,
  onNavigateToAi,
}) => {
  const [activeTab, setActiveTab] = useState<"projects" | "stash">("projects");

  // New Stash item modal/form
  const [showAddStash, setShowAddStash] = useState(false);
  const [brand, setBrand] = useState("");
  const [colorway, setColorway] = useState("");
  const [colorHex, setColorHex] = useState("#d97706");
  const [weightCategory, setWeightCategory] = useState(4);
  const [weightName, setWeightName] = useState("Worsted / Aran");
  const [fiber, setFiber] = useState("100% Acrylic");
  const [skeinsTotal, setSkeinsTotal] = useState(2);
  const [notes, setNotes] = useState("");

  const handleCreateStash = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brand || !colorway) return;

    const newItem: YarnStashItem = {
      id: `stash-${Date.now()}`,
      brand,
      colorway,
      colorHex,
      weightCategory,
      weightName,
      fiber,
      skeinsTotal,
      skeinsRemaining: skeinsTotal,
      notes,
    };

    onAddStashItem(newItem);
    setBrand("");
    setColorway("");
    setNotes("");
    setShowAddStash(false);
  };

  const inProgressProjects = projects.filter((p) => p.status !== "Completed");
  const completedProjects = projects.filter((p) => p.status === "Completed");

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-purple-500/10 border border-amber-200/60 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-xs font-semibold uppercase tracking-wider mb-3">
              <Scissors className="w-3.5 h-3.5" />
              Crafting Studio & Inventory
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              My Crochet WIPs & Yarn Stash
            </h2>
            <p className="text-slate-600 mt-1 text-sm sm:text-base leading-relaxed">
              Track Works-In-Progress with row memory, celebrate finished projects, and manage your yarn stash.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("projects")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                activeTab === "projects"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "bg-white text-slate-700 hover:bg-amber-50 border border-slate-200"
              }`}
            >
              🧶 Active WIPs ({inProgressProjects.length})
            </button>
            <button
              onClick={() => setActiveTab("stash")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                activeTab === "stash"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "bg-white text-slate-700 hover:bg-amber-50 border border-slate-200"
              }`}
            >
              📦 Yarn Stash ({yarnStash.length})
            </button>
          </div>
        </div>
      </div>

      {/* 1. PROJECTS TAB */}
      {activeTab === "projects" && (
        <div className="space-y-8 animate-in fade-in duration-200">
          {/* Active WIPs */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">In-Progress Projects ({inProgressProjects.length})</h3>
            </div>

            {inProgressProjects.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {inProgressProjects.map((proj) => {
                  const totalSteps =
                    proj.patternData?.sections.reduce((acc, s) => acc + s.steps.length, 0) || 10;
                  const completedSteps = proj.completedStepIds?.length || 0;
                  const pct = Math.min(100, Math.round((completedSteps / totalSteps) * 100));
                  const thumbUrl = getPatternPreviewImage({
                    id: proj.patternId,
                    image: proj.patternData?.image,
                    category: proj.category,
                  });

                  return (
                    <div
                      key={proj.id}
                      className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-xs hover:border-amber-300 transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start gap-3.5">
                          {thumbUrl && (
                            <div className="w-16 h-16 rounded-2xl overflow-hidden border border-slate-200 bg-[#F7F3EC] shrink-0">
                              <img
                                src={thumbUrl}
                                alt={proj.title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <span className="text-xs font-bold px-2.5 py-0.5 bg-amber-100 text-amber-900 rounded-lg">
                                {proj.category}
                              </span>
                              <span className="text-xs text-slate-400">
                                Updated {new Date(proj.lastWorkedOn).toLocaleDateString()}
                              </span>
                            </div>
                            <h4 className="font-bold text-slate-900 text-base sm:text-lg leading-snug">
                              {proj.title}
                            </h4>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="mt-4 space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                            <span>Step Progress</span>
                            <span className="text-amber-800 font-bold">{pct}%</span>
                          </div>
                          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                            <div
                              className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        {/* Row counters status */}
                        {proj.counters && proj.counters.length > 0 && (
                          <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-100 text-xs">
                            <span className="text-slate-400 font-medium">Counter:</span>
                            <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">
                              {proj.counters[0].name}: {proj.counters[0].current}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-4 mt-4 border-t border-slate-100">
                        <button
                          onClick={() => onDeleteProject(proj.id)}
                          className="text-xs text-slate-400 hover:text-rose-600 p-2 transition-colors"
                          title="Delete Project"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => (onExportProject ? onExportProject(proj) : onResumeProject(proj))}
                            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors shadow-2xs"
                            title="Export project progress report as PDF"
                          >
                            <FileDown className="w-3.5 h-3.5 text-slate-600" />
                            <span>Export PDF</span>
                          </button>
                          <button
                            onClick={() => onResumeProject(proj)}
                            className="flex items-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-colors shadow-2xs"
                          >
                            <span>Resume Tracking</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-slate-300 p-6">
                <Scissors className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <h4 className="font-bold text-slate-800 text-sm">No Active WIPs</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Pick a pattern from the library or create a custom idea with AI to start tracking rows!
                </p>
                <button
                  onClick={onNavigateToAi}
                  className="mt-4 px-4 py-2 bg-amber-600 text-white rounded-xl text-xs font-bold hover:bg-amber-700 transition-colors"
                >
                  Create AI Project
                </button>
              </div>
            )}
          </div>

          {/* Finished Projects Gallery */}
          {completedProjects.length > 0 && (
            <div className="space-y-4 pt-4 border-t border-slate-200">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Finished Projects Gallery ({completedProjects.length})
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {completedProjects.map((proj) => {
                  const thumbUrl = getPatternPreviewImage({
                    id: proj.patternId,
                    image: proj.patternData?.image,
                    category: proj.category,
                  });
                  return (
                    <div key={proj.id} className="bg-emerald-50/40 border border-emerald-200 rounded-3xl overflow-hidden shadow-xs">
                      {thumbUrl && (
                        <div className="aspect-[4/3] w-full overflow-hidden border-b border-emerald-200/70 bg-[#F7F3EC]">
                          <img src={thumbUrl} alt={proj.title} className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="p-5">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold px-2 py-0.5 bg-emerald-100 text-emerald-900 rounded-md">
                            Completed
                          </span>
                          <span className="text-xs text-emerald-700 font-medium">
                            {new Date(proj.lastWorkedOn).toLocaleDateString()}
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-900 text-sm">{proj.title}</h4>
                        <p className="text-xs text-slate-500 mt-1">Hook: {proj.hookUsed || "Standard"}</p>
                        <div className="mt-3 pt-2 border-t border-emerald-200/50 flex items-center justify-between">
                          <button
                            onClick={() => (onExportProject ? onExportProject(proj) : onResumeProject(proj))}
                            className="inline-flex items-center gap-1 text-xs text-emerald-800 font-semibold hover:underline"
                            title="Export finished project summary as PDF"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                            <span>Export PDF</span>
                          </button>
                          <button
                            onClick={() => onResumeProject(proj)}
                            className="text-xs text-emerald-800 font-bold hover:underline"
                          >
                            View Details →
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. YARN STASH TAB */}
      {activeTab === "stash" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">My Yarn Stash Inventory</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Keep track of your yarn skeins, dye lots, and remaining yardage for easy project pairing.
              </p>
            </div>

            <button
              onClick={() => setShowAddStash(!showAddStash)}
              className="flex items-center gap-1.5 px-4 py-2 bg-amber-600 text-white rounded-xl text-xs font-bold hover:bg-amber-700 transition-colors shadow-2xs"
            >
              <Plus className="w-4 h-4" /> Add Yarn to Stash
            </button>
          </div>

          {/* Add Stash Item Form */}
          {showAddStash && (
            <form onSubmit={handleCreateStash} className="bg-white border border-amber-300 rounded-3xl p-6 shadow-sm space-y-4">
              <h4 className="font-bold text-slate-900 text-sm">Add New Skein / Yarn</h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Brand / Yarn Name</label>
                  <input
                    required
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="e.g. Lion Brand Wool-Ease"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Colorway Name</label>
                  <input
                    required
                    type="text"
                    value={colorway}
                    onChange={(e) => setColorway(e.target.value)}
                    placeholder="e.g. Mustard / Forest Green"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Color Tag (Hex / Picker)</label>
                  <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                    <input
                      type="color"
                      value={colorHex}
                      onChange={(e) => setColorHex(e.target.value)}
                      className="w-7 h-7 rounded-lg border-0 cursor-pointer p-0"
                    />
                    <span className="text-xs font-mono font-bold text-slate-700">{colorHex}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Weight Category</label>
                  <select
                    value={weightCategory}
                    onChange={(e) => {
                      const num = parseInt(e.target.value);
                      setWeightCategory(num);
                      const names = ["Lace", "Fingering", "Sport", "DK", "Worsted", "Bulky", "Super Bulky", "Jumbo"];
                      setWeightName(names[num] || "Worsted");
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  >
                    <option value={0}>0 - Lace / Thread</option>
                    <option value={1}>1 - Super Fine / Fingering</option>
                    <option value={2}>2 - Fine / Sport</option>
                    <option value={3}>3 - Light / DK</option>
                    <option value={4}>4 - Medium / Worsted</option>
                    <option value={5}>5 - Bulky / Chunky</option>
                    <option value={6}>6 - Super Bulky / Chenille</option>
                    <option value={7}>7 - Jumbo</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Fiber Content</label>
                  <input
                    type="text"
                    value={fiber}
                    onChange={(e) => setFiber(e.target.value)}
                    placeholder="e.g. 100% Cotton or 80% Acrylic / 20% Wool"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Skeins Count</label>
                  <input
                    type="number"
                    min={1}
                    value={skeinsTotal}
                    onChange={(e) => setSkeinsTotal(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddStash(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 text-white rounded-xl text-xs font-bold hover:bg-amber-700"
                >
                  Save to Stash
                </button>
              </div>
            </form>
          )}

          {/* Stash Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {yarnStash.map((item) => (
              <div key={item.id} className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-5 h-5 rounded-full border border-slate-200 shadow-2xs"
                        style={{ backgroundColor: item.colorHex }}
                      />
                      <span className="text-xs font-bold text-slate-800">{item.colorway}</span>
                    </div>

                    <button
                      onClick={() => onDeleteStashItem(item.id)}
                      className="text-slate-300 hover:text-rose-500 transition-colors"
                      title="Delete Stash Item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <h4 className="font-bold text-slate-900 text-base">{item.brand}</h4>
                  <div className="mt-2 space-y-1 text-xs text-slate-600">
                    <p><span className="font-medium text-slate-400">Weight:</span> Category {item.weightCategory} ({item.weightName})</p>
                    <p><span className="font-medium text-slate-400">Fiber:</span> {item.fiber}</p>
                    <p><span className="font-medium text-slate-400">Skeins:</span> {item.skeinsRemaining} of {item.skeinsTotal}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
