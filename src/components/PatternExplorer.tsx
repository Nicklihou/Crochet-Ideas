import React, { useState } from "react";
import { Search, Sparkles, Filter, Clock, Scissors, ChevronRight, Bookmark, Tag } from "lucide-react";
import { SAMPLE_PATTERNS } from "../data/crochetKnowledge";
import { CrochetPattern, TerminologyType, SkillLevel } from "../types";

interface Props {
  customPatterns: CrochetPattern[];
  terminology: TerminologyType;
  onSelectPattern: (pattern: CrochetPattern) => void;
  onNavigateToAi: () => void;
}

export const PatternExplorer: React.FC<Props> = ({
  customPatterns,
  terminology,
  onSelectPattern,
  onNavigateToAi,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("All");

  const allPatterns = [...SAMPLE_PATTERNS, ...customPatterns];

  const categories = [
    "All",
    "Amigurumi",
    "Wearables",
    "Blankets",
    "Accessories",
    "Home Decor",
    "Quick Gifts",
  ];

  const difficulties: ("All" | SkillLevel)[] = ["All", "Beginner", "Easy", "Intermediate", "Advanced"];

  const filteredPatterns = allPatterns.filter((pattern) => {
    const matchesSearch =
      pattern.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (pattern.subtitle && pattern.subtitle.toLowerCase().includes(searchQuery.toLowerCase())) ||
      pattern.materials.some((m) => m.toLowerCase().includes(searchQuery.toLowerCase())) ||
      pattern.category.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = selectedCategory === "All" || pattern.category === selectedCategory;
    const matchesDifficulty = selectedDifficulty === "All" || pattern.difficulty === selectedDifficulty;

    return matchesSearch && matchesCategory && matchesDifficulty;
  });

  return (
    <div className="space-y-6">
      {/* Hero Banner with CTA */}
      <div className="bg-gradient-to-br from-amber-500/10 via-orange-500/10 to-rose-500/10 border border-amber-200/60 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-xs font-semibold uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              Interactive Crochet Pattern Collection
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Crochet Ideas & Step-by-Step Patterns
            </h2>
            <p className="text-slate-600 mt-2 text-sm sm:text-base leading-relaxed">
              Explore tested patterns with built-in row counters, materials checklists, and instant {terminology} terminology support.
            </p>
          </div>

          <button
            onClick={onNavigateToAi}
            className="flex items-center justify-center gap-2 px-5 py-3.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white rounded-2xl font-bold text-sm shadow-md transition-all shrink-0 hover:scale-[1.02]"
          >
            <Sparkles className="w-4 h-4" />
            <span>Design Custom AI Pattern</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search patterns (e.g. beanie, bunny, sunflower tote, cotton, blanket)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">Difficulty:</span>
            <select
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
              className={`px-3.5 py-1.5 rounded-full font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? "bg-amber-600 text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Pattern Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPatterns.map((pattern) => (
          <div
            key={pattern.id}
            id={`pattern-card-${pattern.id}`}
            onClick={() => onSelectPattern(pattern)}
            className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-xs hover:shadow-md hover:border-amber-300 transition-all flex flex-col justify-between cursor-pointer group"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold px-2.5 py-1 bg-amber-100/80 text-amber-900 rounded-lg">
                  {pattern.category}
                </span>

                <div className="flex items-center gap-1.5">
                  {pattern.isCustomAi && (
                    <span className="text-xs font-bold px-2 py-0.5 bg-purple-100 text-purple-800 rounded-md flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> AI
                    </span>
                  )}
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                      pattern.difficulty === "Beginner"
                        ? "bg-emerald-100 text-emerald-800"
                        : pattern.difficulty === "Easy"
                        ? "bg-blue-100 text-blue-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {pattern.difficulty}
                  </span>
                </div>
              </div>

              <h3 className="font-bold text-slate-900 text-lg group-hover:text-amber-800 transition-colors leading-snug">
                {pattern.title}
              </h3>
              {pattern.subtitle && (
                <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                  {pattern.subtitle}
                </p>
              )}

              {/* Specs pill */}
              <div className="grid grid-cols-2 gap-2 my-4 p-3 bg-slate-50 rounded-2xl text-xs text-slate-600 border border-slate-100">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{pattern.estimatedTime}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Scissors className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-semibold text-slate-800 truncate">{pattern.hook}</span>
                </div>
              </div>

              {/* Materials sample */}
              <div className="text-xs text-slate-500 line-clamp-2 mb-4">
                <span className="font-semibold text-slate-700">Yarn:</span> {pattern.materials.join(", ")}
              </div>
            </div>

            {/* Start project button */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-amber-700 group-hover:text-amber-800">
              <span className="flex items-center gap-1">
                <span>{pattern.sections.reduce((acc, s) => acc + s.steps.length, 0)} Step Instructions</span>
              </span>
              <div className="flex items-center gap-1 text-xs bg-amber-50 group-hover:bg-amber-100 px-3 py-1.5 rounded-xl transition-colors">
                <span>Start Interactive</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredPatterns.length === 0 && (
        <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-slate-300 p-8">
          <Bookmark className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No patterns found matching filters</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Try adjusting your search or ask our AI Pattern Designer to generate a custom pattern for you!
          </p>
          <button
            onClick={onNavigateToAi}
            className="mt-4 px-4 py-2 bg-amber-600 text-white rounded-xl text-xs font-bold hover:bg-amber-700 transition-colors"
          >
            Create with AI Designer
          </button>
        </div>
      )}
    </div>
  );
};
