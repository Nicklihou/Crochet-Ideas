import React, { useState, useEffect, useRef } from "react";
import {
  BookOpen,
  Sparkles,
  Package,
  Stethoscope,
  Calculator,
  FolderHeart,
  Globe,
  Scissors,
  Layers,
  Search,
  Menu,
  X,
  Mic,
  Radio,
} from "lucide-react";
import { TerminologyType, CrochetPattern, ActiveProject, YarnStashItem } from "./types";
import { SAMPLE_PATTERNS } from "./data/crochetKnowledge";
import { StitchDictionary } from "./components/StitchDictionary";
import { PatternExplorer } from "./components/PatternExplorer";
import { InteractivePatternTracker } from "./components/InteractivePatternTracker";
import { AiPatternGenerator } from "./components/AiPatternGenerator";
import { StashMatchmaker } from "./components/StashMatchmaker";
import { CrochetDoctor } from "./components/CrochetDoctor";
import { CrochetCalculators } from "./components/CrochetCalculators";
import { ProjectManager } from "./components/ProjectManager";
import { LiveVoiceCompanion } from "./components/LiveVoiceCompanion";
import { executeLiveVoiceTool, LiveAppSnapshot, AppNavTab } from "./utils/liveToolExecutor";

type NavTab = AppNavTab;

export function App() {
  // Terminology Preference: US vs UK
  const [terminology, setTerminology] = useState<TerminologyType>(() => {
    return (localStorage.getItem("crochet_terminology") as TerminologyType) || "US";
  });

  // Active Navigation Tab
  const [activeTab, setActiveTab] = useState<NavTab>("patterns");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Selected Active Pattern for Interactive Tracker (if any)
  const [activePattern, setActivePattern] = useState<CrochetPattern | null>(null);
  const [activeProject, setActiveProject] = useState<ActiveProject | undefined>(undefined);
  const [openTrackerWithExport, setOpenTrackerWithExport] = useState(false);

  // Custom AI Generated patterns
  const [customPatterns, setCustomPatterns] = useState<CrochetPattern[]>(() => {
    try {
      const saved = localStorage.getItem("crochet_custom_patterns");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Active user projects (WIPs)
  const [projects, setProjects] = useState<ActiveProject[]>(() => {
    try {
      const saved = localStorage.getItem("crochet_active_projects");
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    // Default starter project from sample
    const starterPattern = SAMPLE_PATTERNS[0];
    return [
      {
        id: "proj-sample-1",
        title: starterPattern.title,
        category: starterPattern.category,
        patternId: starterPattern.id,
        patternData: starterPattern,
        currentSectionIndex: 0,
        currentStepIndex: 0,
        completedStepIds: ["0-0", "0-1"],
        counters: [
          { id: "main-counter", name: "Main Round / Row", current: 2 },
          { id: "repeat-counter", name: "Increase Repeats", current: 6 },
        ],
        notes: "Using 3.5mm ergonomic hook with cream velvet chenille yarn.",
        startedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        lastWorkedOn: new Date().toISOString(),
        status: "In Progress",
        hookUsed: starterPattern.hook,
      },
    ];
  });

  // Yarn stash items
  const [yarnStash, setYarnStash] = useState<YarnStashItem[]>(() => {
    try {
      const saved = localStorage.getItem("crochet_yarn_stash");
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [
      {
        id: "stash-1",
        brand: "Lion Brand Wool-Ease Thick & Quick",
        colorway: "Butterscotch Gold",
        colorHex: "#d97706",
        weightCategory: 6,
        weightName: "Super Bulky",
        fiber: "80% Acrylic / 20% Wool",
        skeinsTotal: 2,
        skeinsRemaining: 2,
        notes: "Dye lot #4892 - Super cozy for winter beanies",
      },
      {
        id: "stash-2",
        brand: "Lily Sugar 'n Cream",
        colorway: "Sage Moss",
        colorHex: "#15803d",
        weightCategory: 4,
        weightName: "Worsted",
        fiber: "100% Cotton",
        skeinsTotal: 3,
        skeinsRemaining: 2,
        notes: "Great for tote bags and kitchen washcloths",
      },
    ];
  });

  // Doctor Question pre-fill
  const [doctorInitialQuestion, setDoctorInitialQuestion] = useState("");

  // Live Voice Companion state
  const [voicePanelOpen, setVoicePanelOpen] = useState(false);
  const [isVoiceConnected, setIsVoiceConnected] = useState(false);
  const [lastVoiceEdit, setLastVoiceEdit] = useState<{
    summary: string;
    target?: string;
    timestamp: number;
  } | null>(null);
  const voiceHighlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep synchronous snapshot ref so chained voice tool calls in one turn see each other's updates
  const liveSnapshotRef = useRef<LiveAppSnapshot>({
    terminology,
    activeTab,
    activePattern,
    activeProject,
    projects,
    customPatterns,
    yarnStash,
  });
  liveSnapshotRef.current = {
    terminology,
    activeTab,
    activePattern,
    activeProject,
    projects,
    customPatterns,
    yarnStash,
  };

  // Persist State to LocalStorage
  useEffect(() => {
    localStorage.setItem("crochet_terminology", terminology);
  }, [terminology]);

  useEffect(() => {
    localStorage.setItem("crochet_custom_patterns", JSON.stringify(customPatterns));
  }, [customPatterns]);

  useEffect(() => {
    localStorage.setItem("crochet_active_projects", JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem("crochet_yarn_stash", JSON.stringify(yarnStash));
  }, [yarnStash]);

  // Handlers
  const handleSelectPattern = (pattern: CrochetPattern) => {
    // Check if an existing active project matches (preserving any live voice edits)
    const existing = projects.find((p) => p.patternId === pattern.id || p.title === pattern.title);
    setActiveProject(existing);
    setActivePattern(existing?.patternData || pattern);
  };

  const handleResumeProject = (project: ActiveProject) => {
    if (project.patternData) {
      setActivePattern(project.patternData);
      setActiveProject(project);
    } else {
      // Find in library
      const matched = [...SAMPLE_PATTERNS, ...customPatterns].find((p) => p.id === project.patternId);
      if (matched) {
        setActivePattern(matched);
        setActiveProject(project);
      }
    }
  };

  const handleExportProject = (project: ActiveProject) => {
    setOpenTrackerWithExport(true);
    handleResumeProject(project);
  };

  const handleUpdateProject = (updated: ActiveProject) => {
    setActiveProject((curr) => (curr && curr.id === updated.id ? updated : updated));
    setProjects((prev) => {
      const idx = prev.findIndex((p) => p.id === updated.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = updated;
        return next;
      }
      return [updated, ...prev];
    });
  };

  const handleDeleteProject = (projectId: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    if (activeProject?.id === projectId) {
      setActiveProject(undefined);
    }
  };

  const handleAddStashItem = (item: YarnStashItem) => {
    setYarnStash((prev) => [item, ...prev]);
  };

  const handleDeleteStashItem = (itemId: string) => {
    setYarnStash((prev) => prev.filter((i) => i.id !== itemId));
  };

  const handleSavePattern = (pattern: CrochetPattern) => {
    setCustomPatterns((prev) => [pattern, ...prev]);
  };

  const handleAskDoctorForStep = (stepText: string, patternTitle: string) => {
    setDoctorInitialQuestion(`In the pattern "${patternTitle}", what does this instruction mean and how do I do it correctly: "${stepText}"?`);
    setActivePattern(null);
    setActiveTab("doctor");
  };

  // Live Voice mutation helper: updates active pattern + project + customPatterns in lockstep
  const updatePatternLive = (updatedPattern: CrochetPattern, updatedProject?: ActiveProject) => {
    setActivePattern(updatedPattern);
    liveSnapshotRef.current = { ...liveSnapshotRef.current, activePattern: updatedPattern };

    // Keep customPatterns in sync if this pattern lives there
    setCustomPatterns((prev) => {
      const idx = prev.findIndex((p) => p.id === updatedPattern.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = updatedPattern;
        liveSnapshotRef.current = { ...liveSnapshotRef.current, customPatterns: next };
        return next;
      }
      return prev;
    });

    if (updatedProject) {
      setActiveProject(updatedProject);
      liveSnapshotRef.current = { ...liveSnapshotRef.current, activeProject: updatedProject };
      setProjects((prev) => {
        const idx = prev.findIndex((p) => p.id === updatedProject.id);
        const next = idx >= 0 ? prev.map((p, i) => (i === idx ? updatedProject : p)) : [updatedProject, ...prev];
        liveSnapshotRef.current = { ...liveSnapshotRef.current, projects: next };
        return next;
      });
    }
  };

  const triggerVoiceHighlight = (summary: string, target?: string) => {
    if (voiceHighlightTimerRef.current) clearTimeout(voiceHighlightTimerRef.current);
    setLastVoiceEdit({ summary, target, timestamp: Date.now() });
    voiceHighlightTimerRef.current = setTimeout(() => {
      setLastVoiceEdit(null);
    }, 6000);
  };

  const handleVoiceToolCall = (toolName: string, args: Record<string, any>) => {
    const outcome = executeLiveVoiceTool(toolName, args, liveSnapshotRef.current, {
      setTerminology: (t) => {
        liveSnapshotRef.current = { ...liveSnapshotRef.current, terminology: t };
        setTerminology(t);
      },
      setActiveTab: (tab) => {
        liveSnapshotRef.current = { ...liveSnapshotRef.current, activeTab: tab };
        setActiveTab(tab);
      },
      setActivePattern: (p) => {
        liveSnapshotRef.current = { ...liveSnapshotRef.current, activePattern: p };
        setActivePattern(p);
      },
      setActiveProject: (proj) => {
        liveSnapshotRef.current = { ...liveSnapshotRef.current, activeProject: proj };
        setActiveProject(proj);
      },
      upsertProject: (proj) => {
        const prev = liveSnapshotRef.current.projects;
        const idx = prev.findIndex((p) => p.id === proj.id);
        const next = idx >= 0 ? prev.map((p, i) => (i === idx ? proj : p)) : [proj, ...prev];
        liveSnapshotRef.current = { ...liveSnapshotRef.current, projects: next };
        setProjects(next);
      },
      updatePatternLive,
      setOpenTrackerWithExport,
      addStashItem: (item) => {
        const next = [item, ...liveSnapshotRef.current.yarnStash];
        liveSnapshotRef.current = { ...liveSnapshotRef.current, yarnStash: next };
        setYarnStash(next);
      },
      updateStashList: (next) => {
        liveSnapshotRef.current = { ...liveSnapshotRef.current, yarnStash: next };
        setYarnStash(next);
      },
    });

    if (outcome.status === "success") {
      triggerVoiceHighlight(outcome.summary, outcome.highlightTarget);
    }
    return outcome;
  };

  const handlePatternGeneratedByVoice = (pattern: CrochetPattern) => {
    const newProj: ActiveProject = {
      id: `proj-${pattern.id}`,
      title: pattern.title,
      category: pattern.category,
      patternId: pattern.id,
      patternData: pattern,
      currentSectionIndex: 0,
      currentStepIndex: 0,
      completedStepIds: [],
      counters: [
        { id: "main-counter", name: "Main Row / Round", current: 0 },
        { id: "repeat-counter", name: "Section Repeats", current: 0 },
      ],
      notes: "",
      startedAt: new Date().toISOString(),
      lastWorkedOn: new Date().toISOString(),
      status: "In Progress",
      hookUsed: pattern.hook,
    };
    setCustomPatterns((prev) => [pattern, ...prev]);
    setProjects((prev) => [newProj, ...prev]);
    setActiveProject(newProj);
    setActivePattern(pattern);
    triggerVoiceHighlight(`Created & opened "${pattern.title}"`, "header");
  };

  const navItems: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "patterns", label: "Ideas & Patterns", icon: Scissors },
    { id: "academy", label: "Stitch Academy", icon: BookOpen },
    { id: "ai-designer", label: "AI Pattern Studio", icon: Sparkles },
    { id: "stash-matchmaker", label: "Stash Matchmaker", icon: Package },
    { id: "doctor", label: "Crochet Doctor", icon: Stethoscope },
    { id: "calculators", label: "Tools & Calculators", icon: Calculator },
    { id: "projects", label: "My WIPs & Stash", icon: FolderHeart },
  ];

  return (
    <div className="min-h-screen bg-slate-50/60 text-slate-900 flex flex-col font-sans selection:bg-amber-200">
      {/* Top Main Navigation Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-18">
            {/* Logo */}
            <div
              onClick={() => {
                setActivePattern(null);
                setActiveTab("patterns");
              }}
              className="flex items-center gap-3 cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
                <span className="text-xl">🧶</span>
              </div>
              <div>
                <span className="text-lg font-black text-slate-900 tracking-tight block leading-none">
                  Crochet Haven
                </span>
                <span className="text-2xs text-amber-700 font-bold uppercase tracking-wider block mt-0.5">
                  Ideas • Academy • AI Studio
                </span>
              </div>
            </div>

            {/* Desktop Navigation Tabs */}
            <nav className="hidden lg:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id && !activePattern;
                return (
                  <button
                    key={item.id}
                    id={`nav-tab-${item.id}`}
                    onClick={() => {
                      setActivePattern(null);
                      setActiveTab(item.id);
                    }}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? "bg-amber-100/90 text-amber-950 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? "text-amber-700" : "text-slate-400"}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Voice Co-Pilot, Terminology Switcher & Mobile toggle */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setVoicePanelOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-2xs ${
                  isVoiceConnected
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-300/60"
                    : "bg-slate-900 hover:bg-slate-800 text-white"
                }`}
                title="Open Hands-Free Live Voice Companion"
              >
                {isVoiceConnected ? (
                  <Radio className="w-3.5 h-3.5 animate-pulse" />
                ) : (
                  <Mic className="w-3.5 h-3.5 text-amber-400" />
                )}
                <span className="hidden sm:inline">{isVoiceConnected ? "Voice Live" : "Voice"}</span>
              </button>

              {/* US vs UK Terminology Toggle */}
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
                <button
                  onClick={() => setTerminology("US")}
                  className={`px-2.5 py-1 rounded-lg transition-all ${
                    terminology === "US"
                      ? "bg-white text-amber-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                  title="US Terminology (sc = Single Crochet, dc = Double Crochet)"
                >
                  US Terms
                </button>
                <button
                  onClick={() => setTerminology("UK")}
                  className={`px-2.5 py-1 rounded-lg transition-all ${
                    terminology === "UK"
                      ? "bg-white text-amber-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                  title="UK Terminology (dc = Double Crochet, tr = Treble Crochet)"
                >
                  UK Terms
                </button>
              </div>

              {/* Mobile menu button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-slate-200 px-4 pt-2 pb-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id && !activePattern;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActivePattern(null);
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? "bg-amber-100 text-amber-950 font-black"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-amber-700" : "text-slate-400"}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Main App Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activePattern ? (
          <InteractivePatternTracker
            pattern={activePattern}
            activeProject={activeProject}
            terminology={terminology}
            onBack={() => {
              setActivePattern(null);
              setOpenTrackerWithExport(false);
            }}
            onUpdateProject={handleUpdateProject}
            onAskDoctorForStep={handleAskDoctorForStep}
            initialShowExport={openTrackerWithExport}
            lastVoiceEdit={lastVoiceEdit}
            isVoiceActive={isVoiceConnected}
            onOpenVoice={() => setVoicePanelOpen(true)}
          />
        ) : (
          <>
            {activeTab === "patterns" && (
              <PatternExplorer
                customPatterns={customPatterns}
                terminology={terminology}
                onSelectPattern={handleSelectPattern}
                onNavigateToAi={() => setActiveTab("ai-designer")}
              />
            )}

            {activeTab === "academy" && (
              <StitchDictionary
                terminology={terminology}
                onAskDoctor={(stitch) => {
                  setDoctorInitialQuestion(`How do I crochet the ${stitch.name[terminology]} with correct tension and clean edges?`);
                  setActiveTab("doctor");
                }}
              />
            )}

            {activeTab === "ai-designer" && (
              <AiPatternGenerator
                terminology={terminology}
                onPatternGenerated={handleSavePattern}
                onOpenPattern={handleSelectPattern}
              />
            )}

            {activeTab === "stash-matchmaker" && (
              <StashMatchmaker
                terminology={terminology}
                onOpenPattern={handleSelectPattern}
                onSavePattern={handleSavePattern}
              />
            )}

            {activeTab === "doctor" && (
              <CrochetDoctor
                terminology={terminology}
                initialQuestion={doctorInitialQuestion}
              />
            )}

            {activeTab === "calculators" && <CrochetCalculators />}

            {activeTab === "projects" && (
              <ProjectManager
                projects={projects}
                yarnStash={yarnStash}
                terminology={terminology}
                onResumeProject={handleResumeProject}
                onExportProject={handleExportProject}
                onDeleteProject={handleDeleteProject}
                onAddStashItem={handleAddStashItem}
                onDeleteStashItem={handleDeleteStashItem}
                onNavigateToAi={() => setActiveTab("ai-designer")}
              />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto py-6 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">Crochet Haven</span>
            <span>•</span>
            <span>Crafted with love for fiber artists worldwide</span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-slate-400">Current terms: <strong className="text-amber-800">{terminology} Standard</strong></span>
            <span>•</span>
            <button
              onClick={() => {
                setActivePattern(null);
                setActiveTab("academy");
              }}
              className="text-amber-700 hover:underline font-semibold"
            >
              Stitch Dictionary
            </button>
          </div>
        </div>
      </footer>
      {/* Persistent Hands-Free Live Voice Companion */}
      <LiveVoiceCompanion
        isOpen={voicePanelOpen}
        onOpenChange={setVoicePanelOpen}
        appSnapshot={{
          terminology,
          activeTab,
          activePattern,
          activeProject,
          projects,
          customPatterns,
          yarnStash,
        }}
        onConnectionChange={setIsVoiceConnected}
        onExecuteToolCall={handleVoiceToolCall}
        onPatternGeneratedByVoice={handlePatternGeneratedByVoice}
      />
    </div>
  );
}

export default App;
