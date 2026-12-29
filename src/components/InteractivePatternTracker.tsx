import React, { useState, useEffect, useMemo } from "react";
import {
  CheckCircle2,
  Circle,
  Play,
  RotateCcw,
  Plus,
  Minus,
  Sparkles,
  Printer,
  Copy,
  Check,
  HelpCircle,
  ArrowLeft,
  Share2,
  Trophy,
  Scissors,
  Bookmark,
  Volume2,
  VolumeX,
  FileDown,
  FileText,
  X,
  SlidersHorizontal,
  Mic,
  Radio,
  Grid2X2,
  ListChecks,
  Columns2,
  Camera,
} from "lucide-react";
import { CrochetPattern, ActiveProject, RowCounterState, TerminologyType } from "../types";
import { getPatternPreviewImage } from "../data/crochetKnowledge";
import { parseSectionToChart } from "../utils/crochetChartParser";
import { CrochetSymbolChart } from "./CrochetSymbolChart";

interface Props {
  pattern: CrochetPattern;
  activeProject?: ActiveProject;
  terminology: TerminologyType;
  onBack: () => void;
  onUpdateProject?: (project: ActiveProject) => void;
  onAskDoctorForStep?: (stepText: string, patternTitle: string) => void;
  initialShowExport?: boolean;
  lastVoiceEdit?: { summary: string; target?: string; timestamp: number } | null;
  isVoiceActive?: boolean;
  onOpenVoice?: () => void;
}

const DEFAULT_COUNTERS: RowCounterState[] = [
  { id: "main-counter", name: "Main Row / Round", current: 0, target: undefined },
  { id: "repeat-counter", name: "Section Repeats", current: 0, target: undefined },
];

export const InteractivePatternTracker: React.FC<Props> = ({
  pattern,
  activeProject,
  terminology,
  onBack,
  onUpdateProject,
  onAskDoctorForStep,
  initialShowExport = false,
  lastVoiceEdit = null,
  isVoiceActive = false,
  onOpenVoice,
}) => {
  // Sound effect state
  const [soundEnabled, setSoundEnabled] = useState(true);

  // PDF Export Modal & Options State
  const [showExportModal, setShowExportModal] = useState(initialShowExport);
  const [exportOptions, setExportOptions] = useState({
    includeCounters: true,
    includeMaterials: true,
    includeNotes: true,
    includeSteps: true,
    stepsFilter: "all" as "all" | "remaining",
    includeSymbolChart: true,
    includeDesignerNotes: true,
    includeAbbreviations: true,
    includeAssembly: true,
  });

  // Visual Symbol Chart view state
  const [instructionsViewMode, setInstructionsViewMode] = useState<"steps" | "chart" | "split">("split");
  const [activeChartSectionIdx, setActiveChartSectionIdx] = useState<number>(0);
  const [chartLayoutOverride, setChartLayoutOverride] = useState<"auto" | "round" | "flat">("auto");

  // Completed steps tracking (format: `secIndex-stepIndex`)
  const [completedSteps, setCompletedSteps] = useState<string[]>(() => {
    return activeProject?.completedStepIds || [];
  });

  // Multi row counters
  const [counters, setCounters] = useState<RowCounterState[]>(() => {
    if (activeProject?.counters && activeProject.counters.length > 0) {
      return activeProject.counters;
    }
    return DEFAULT_COUNTERS;
  });

  // Project notes
  const [notes, setNotes] = useState(activeProject?.notes || "");
  const [checkedMaterials, setCheckedMaterials] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [customImage, setCustomImage] = useState<string | undefined>(
    activeProject?.patternData?.image || pattern.image
  );

  useEffect(() => {
    setCustomImage(activeProject?.patternData?.image || pattern.image);
  }, [activeProject?.patternData?.image, pattern.image, pattern.id]);

  const previewPhotoUrl = getPatternPreviewImage({
    ...pattern,
    image: customImage || pattern.image,
  });

  // Sync reactive open-export trigger (e.g. from Live Voice)
  useEffect(() => {
    if (initialShowExport) {
      setShowExportModal(true);
    }
  }, [initialShowExport]);

  // Sync external updates (e.g. Live Voice mutations or switching projects) into local tracker state
  useEffect(() => {
    if (activeProject) {
      setCompletedSteps(activeProject.completedStepIds || []);
      setCounters(
        activeProject.counters && activeProject.counters.length > 0
          ? activeProject.counters
          : DEFAULT_COUNTERS
      );
      setNotes(activeProject.notes || "");
    } else {
      setCompletedSteps([]);
      setCounters(DEFAULT_COUNTERS);
      setNotes("");
    }
  }, [activeProject, pattern.id]);

  // Keep activeChartSectionIdx in bounds when switching patterns or when voice edits sections
  useEffect(() => {
    setActiveChartSectionIdx(0);
    setChartLayoutOverride("auto");
  }, [pattern.id]);

  const safeChartSectionIdx = Math.min(
    activeChartSectionIdx,
    Math.max(0, pattern.sections.length - 1)
  );

  // Live parsed symbol chart for the selected pattern section (reacts to US/UK switch & live voice edits)
  const activeSectionChart = useMemo(() => {
    const sec = pattern.sections[safeChartSectionIdx];
    if (!sec) return null;
    return parseSectionToChart(sec, terminology, safeChartSectionIdx, chartLayoutOverride);
  }, [pattern.sections, safeChartSectionIdx, terminology, chartLayoutOverride]);

  const voiceHighlightedStepId = useMemo(() => {
    if (lastVoiceEdit?.target?.startsWith("step-")) {
      return lastVoiceEdit.target.replace("step-", "");
    }
    return null;
  }, [lastVoiceEdit?.target]);

  // Scroll smoothly to any step/section edited live by Voice
  useEffect(() => {
    if (!lastVoiceEdit?.target) return;
    const el = document.getElementById(lastVoiceEdit.target);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [lastVoiceEdit?.timestamp]);

  // Play audio chime
  const playClickSound = () => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5 note
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.08); // A5 note
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.13);
    } catch {
      // Audio context may be restricted in some browser configs
    }
  };

  const playCompleteSound = () => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const notesToPlay = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6 arpeggio
      notesToPlay.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "triangle";
        osc.frequency.value = freq;
        const start = audioCtx.currentTime + i * 0.09;
        gain.gain.setValueAtTime(0.15, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + 0.26);
      });
    } catch {
      // Ignore
    }
  };

  // Calculate overall steps count
  const allStepIds: string[] = [];
  pattern.sections.forEach((sec, secIdx) => {
    sec.steps.forEach((_, stepIdx) => {
      allStepIds.push(`${secIdx}-${stepIdx}`);
    });
  });

  const totalStepsCount = allStepIds.length;
  const completedStepsCount = completedSteps.length;
  const progressPercent = totalStepsCount > 0 ? Math.round((completedStepsCount / totalStepsCount) * 100) : 0;

  // Emit project updates to parent directly on user edits (avoids effect loops with live voice updates)
  const emitProjectUpdate = (
    nextCompleted: string[],
    nextCounters: RowCounterState[],
    nextNotes: string,
    overrideImage?: string
  ) => {
    if (!onUpdateProject) return;
    const effectiveImage = overrideImage !== undefined ? overrideImage : customImage;
    const updatedProj: ActiveProject = {
      id: activeProject?.id || `proj-${pattern.id || Date.now()}`,
      title: pattern.title,
      category: pattern.category,
      patternId: pattern.id,
      patternData: effectiveImage ? { ...pattern, image: effectiveImage } : pattern,
      currentSectionIndex: 0,
      currentStepIndex: 0,
      completedStepIds: nextCompleted,
      counters: nextCounters,
      notes: nextNotes,
      startedAt: activeProject?.startedAt || new Date().toISOString(),
      lastWorkedOn: new Date().toISOString(),
      status:
        nextCompleted.length === totalStepsCount && totalStepsCount > 0
          ? "Completed"
          : "In Progress",
      hookUsed: pattern.hook,
    };
    onUpdateProject(updatedProj);
  };

  const handleUploadProjectPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCustomImage(reader.result);
        emitProjectUpdate(completedSteps, counters, notes, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Toggle step completion
  const toggleStep = (stepId: string) => {
    playClickSound();
    const next = completedSteps.includes(stepId)
      ? completedSteps.filter((id) => id !== stepId)
      : [...completedSteps, stepId];
    if (next.length === totalStepsCount && totalStepsCount > 0 && !completedSteps.includes(stepId)) {
      setShowCelebration(true);
      playCompleteSound();
    }
    setCompletedSteps(next);
    emitProjectUpdate(next, counters, notes);
  };

  // Counter operations
  const updateCounter = (id: string, delta: number) => {
    playClickSound();
    const next = counters.map((c) => {
      if (c.id === id) {
        const nextVal = Math.max(0, c.current + delta);
        return { ...c, current: nextVal };
      }
      return c;
    });
    setCounters(next);
    emitProjectUpdate(completedSteps, next, notes);
  };

  const resetCounter = (id: string) => {
    const next = counters.map((c) => (c.id === id ? { ...c, current: 0 } : c));
    setCounters(next);
    emitProjectUpdate(completedSteps, next, notes);
  };

  const addNewCounter = () => {
    const newId = `counter-${Date.now()}`;
    const next = [...counters, { id: newId, name: `Custom Counter ${counters.length + 1}`, current: 0 }];
    setCounters(next);
    emitProjectUpdate(completedSteps, next, notes);
  };

  const removeCounter = (id: string) => {
    const next = counters.filter((c) => c.id !== id);
    setCounters(next);
    emitProjectUpdate(completedSteps, next, notes);
  };

  const renameCounter = (id: string, newName: string) => {
    const next = counters.map((item) => (item.id === id ? { ...item, name: newName } : item));
    setCounters(next);
    emitProjectUpdate(completedSteps, next, notes);
  };

  const handleNotesChange = (nextNotes: string) => {
    setNotes(nextNotes);
    emitProjectUpdate(completedSteps, counters, nextNotes);
  };

  const handleCopyPattern = () => {
    const textContent = `${pattern.title}
Difficulty: ${pattern.difficulty} | Time: ${pattern.estimatedTime}
Hook: ${pattern.hook}
Materials: ${pattern.materials.join(", ")}

${pattern.sections
  .map(
    (sec) =>
      `## ${sec.sectionName}\n` +
      sec.steps.map((st) => `- ${st.stepNumber}: ${st.instruction} ${st.stitchCount ? `(${st.stitchCount})` : ""}`).join("\n")
  )
  .join("\n\n")}`;

    navigator.clipboard.writeText(textContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportPdf = () => {
    const prevTitle = document.title;
    const safeTitle = (pattern.title || "Crochet_Project").replace(/[^a-zA-Z0-9_-]/g, "_");
    document.title = `${safeTitle}_Progress_CrochetHaven`;
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 1200);
  };

  return (
    <>
      <div className="space-y-6 max-w-5xl mx-auto pb-16 print:hidden">
        {/* Top action bar */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 hover:text-slate-900 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-colors shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Patterns
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`p-2 rounded-xl border text-xs font-semibold transition-colors ${
                soundEnabled
                  ? "bg-amber-50 text-amber-900 border-amber-300"
                  : "bg-white text-slate-500 border-slate-200"
              }`}
              title={soundEnabled ? "Mute row click sounds" : "Enable row click sounds"}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              onClick={handleCopyPattern}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 text-slate-700 hover:text-slate-900 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? "Copied!" : "Copy Pattern"}</span>
            </button>

            {onOpenVoice && (
              <button
                onClick={onOpenVoice}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-2xs ${
                  isVoiceActive
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-300/60"
                    : "bg-slate-900 hover:bg-slate-800 text-white"
                }`}
                title="Talk hands-free to edit steps, update row counters, or add notes live"
              >
                {isVoiceActive ? (
                  <Radio className="w-4 h-4 animate-pulse" />
                ) : (
                  <Mic className="w-4 h-4 text-amber-400" />
                )}
                <span>{isVoiceActive ? "Voice Live" : "Voice Edit"}</span>
              </button>
            )}

            <button
              onClick={() => setShowExportModal(true)}
              id="export-progress-pdf-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all shadow-2xs hover:shadow-xs"
              title="Export project progress report as a PDF document for printing or saving"
            >
              <FileDown className="w-4 h-4" />
              <span>Export Progress (PDF)</span>
            </button>

            <button
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 text-slate-700 hover:text-slate-900 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-colors"
              title="Quick browser print / save as PDF"
            >
              <Printer className="w-4 h-4" />
              <span>Quick Print</span>
            </button>
          </div>
        </div>

      {/* Live Voice Edit Confirmation Banner */}
      {lastVoiceEdit && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-emerald-50 border border-emerald-300 text-emerald-950 rounded-2xl text-xs shadow-2xs animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2 font-semibold">
            <Radio className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Live Voice Change Applied:</span>
            <span className="font-bold text-emerald-900">{lastVoiceEdit.summary}</span>
          </div>
          <span className="text-2xs text-emerald-700 font-mono shrink-0">Saved live</span>
        </div>
      )}

      {/* Pattern Header Card */}
      <div
        id="header"
        className={`bg-white border rounded-3xl p-6 sm:p-8 shadow-xs relative overflow-hidden transition-all ${
          lastVoiceEdit?.target === "header"
            ? "border-emerald-400 ring-4 ring-emerald-200/70"
            : "border-slate-200"
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start gap-5 flex-1 min-w-0">
            {/* Finished Pattern Preview Photo */}
            {previewPhotoUrl && (
              <div className="w-full sm:w-44 md:w-48 shrink-0 space-y-2">
                <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-slate-200 bg-[#F7F3EC] shadow-2xs">
                  <img
                    src={previewPhotoUrl}
                    alt={pattern.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <label className="inline-flex items-center justify-center gap-1.5 w-full px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-2xs font-semibold text-slate-600 hover:text-amber-900 cursor-pointer transition-colors">
                  <Camera className="w-3.5 h-3.5" />
                  <span>{customImage && customImage !== pattern.image ? "Change My Photo" : "Upload My WIP Photo"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadProjectPhoto}
                    className="hidden"
                  />
                </label>
              </div>
            )}

            <div className="space-y-2 flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold px-2.5 py-1 bg-amber-100 text-amber-900 rounded-lg">
                  {pattern.category}
                </span>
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
                <span className="text-xs font-medium px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg">
                  ⏱️ {pattern.estimatedTime}
                </span>
                <span className="text-xs font-mono font-bold px-2.5 py-1 bg-purple-100 text-purple-800 rounded-lg">
                  {terminology} Terminology
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {pattern.title}
              </h1>
              {pattern.subtitle && <p className="text-sm sm:text-base text-slate-600">{pattern.subtitle}</p>}
            </div>
          </div>

          {/* Quick specs */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 lg:w-60 shrink-0 text-xs space-y-2 text-slate-700">
            <div>
              <span className="text-slate-400 font-medium block">Crochet Hook:</span>
              <span className="font-bold text-slate-900 text-sm">{pattern.hook}</span>
            </div>
            {pattern.finishedSize && (
              <div>
                <span className="text-slate-400 font-medium block">Finished Dimensions:</span>
                <span className="font-semibold text-slate-800">{pattern.finishedSize}</span>
              </div>
            )}
            {pattern.gauge && (
              <div>
                <span className="text-slate-400 font-medium block">Gauge:</span>
                <span className="font-semibold text-slate-800">{pattern.gauge}</span>
              </div>
            )}
          </div>
        </div>

        {/* Global Progress Bar */}
        <div className="mt-6 pt-6 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-2">
            <span className="flex items-center gap-1.5">
              <Scissors className="w-4 h-4 text-amber-600" />
              Project Progress: {completedStepsCount} of {totalStepsCount} Steps Completed
            </span>
            <span className="text-amber-700 font-black text-sm">{progressPercent}%</span>
          </div>

          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Floating Smart Row Counters Strip */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-3xl p-5 sm:p-6 shadow-md">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse" />
            <h3 className="font-bold text-base sm:text-lg">Smart Multi-Row Counter</h3>
          </div>
          <button
            onClick={addNewCounter}
            className="flex items-center gap-1 text-xs bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-xl transition-colors font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Sub-Counter
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {counters.map((c) => (
            <div
              key={c.id}
              id={`counter-${c.id}`}
              className={`bg-white/10 border rounded-2xl p-4 flex flex-col justify-between transition-all ${
                lastVoiceEdit?.target === `counter-${c.id}`
                  ? "border-amber-400 ring-2 ring-amber-400/70 bg-amber-500/15"
                  : "border-white/15"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <input
                  type="text"
                  value={c.name}
                  onChange={(e) => renameCounter(c.id, e.target.value)}
                  className="bg-transparent text-xs font-bold text-amber-300 focus:outline-none border-b border-transparent focus:border-amber-400"
                />
                {counters.length > 1 && (
                  <button
                    onClick={() => removeCounter(c.id)}
                    className="text-white/40 hover:text-rose-400 text-xs px-1"
                    title="Remove Counter"
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="text-center my-3">
                <span className="text-4xl sm:text-5xl font-black font-mono tracking-tight text-white">
                  {c.current}
                </span>
                <span className="text-xs text-white/50 block mt-1">Current Count</span>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                <button
                  onClick={() => updateCounter(c.id, -1)}
                  className="flex-1 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold flex items-center justify-center transition-colors"
                  title="Minus 1"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  onClick={() => resetCounter(c.id)}
                  className="px-3 py-2 bg-white/10 hover:bg-rose-500/30 text-white/70 hover:text-white rounded-xl transition-colors"
                  title="Reset to 0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => updateCounter(c.id, 1)}
                  className="flex-1 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl flex items-center justify-center transition-colors shadow-xs"
                  title="Plus 1"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Materials & Notions Checklist + Designer Notes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div
          id="materials"
          className={`bg-white border rounded-3xl p-5 sm:p-6 shadow-xs transition-all ${
            lastVoiceEdit?.target === "materials" || lastVoiceEdit?.target === "notions"
              ? "border-emerald-400 ring-4 ring-emerald-200/70"
              : "border-slate-200"
          }`}
        >
          <h3 className="font-bold text-slate-900 text-base mb-3 flex items-center gap-2">
            <span>🧶</span> Required Materials & Yarn
          </h3>
          <div className="space-y-2">
            {pattern.materials.map((mat, idx) => {
              const isChecked = checkedMaterials.includes(idx);
              return (
                <div
                  key={idx}
                  onClick={() =>
                    setCheckedMaterials((prev) => (isChecked ? prev.filter((i) => i !== idx) : [...prev, idx]))
                  }
                  className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                    isChecked
                      ? "bg-slate-50 border-slate-200 text-slate-400 line-through"
                      : "bg-amber-50/40 border-amber-200/60 text-slate-800 hover:bg-amber-50"
                  }`}
                >
                  <div className="mt-0.5">
                    {isChecked ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Circle className="w-4 h-4 text-amber-500" />
                    )}
                  </div>
                  <span className="leading-snug">{mat}</span>
                </div>
              );
            })}
          </div>

          {pattern.notions && pattern.notions.length > 0 && (
            <div className="mt-4 pt-3 border-t border-slate-100 text-xs">
              <span className="font-bold text-slate-700 block mb-1">Notions & Tools:</span>
              <p className="text-slate-600">{pattern.notions.join(" • ")}</p>
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base mb-3 flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-amber-600" /> Designer Notes & Tips
            </h3>
            <ul className="space-y-2 text-xs text-slate-700">
              {pattern.designerNotes.map((note, idx) => (
                <li key={idx} className="flex items-start gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/70">
                  <span className="text-amber-600 font-bold">•</span>
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Abbreviation Legend */}
          {pattern.abbreviations && pattern.abbreviations.length > 0 && (
            <div className="mt-4 pt-3 border-t border-slate-100">
              <span className="font-bold text-slate-800 text-xs block mb-1.5">Abbreviations Used:</span>
              <div className="flex flex-wrap gap-1.5">
                {pattern.abbreviations.map((abbr, idx) => (
                  <span
                    key={idx}
                    className="text-xs px-2 py-0.5 bg-slate-100 border border-slate-200 rounded-md font-mono text-slate-700"
                    title={abbr.meaning}
                  >
                    <span className="font-bold text-amber-800">{abbr.abbr}:</span> {abbr.meaning}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Step-by-Step Sections & Visual Symbol Chart */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Pattern Instructions & Symbol Diagram</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any step or chart row/round to mark it complete · Syncs live with voice edits
            </p>
          </div>

          {/* View Mode Segmented Control */}
          <div className="inline-flex items-center bg-slate-100 border border-slate-200 rounded-xl p-1 text-xs self-start sm:self-auto">
            <button
              id="view-mode-steps"
              type="button"
              onClick={() => setInstructionsViewMode("steps")}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                instructionsViewMode === "steps"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>Written Steps</span>
            </button>
            <button
              id="view-mode-split"
              type="button"
              onClick={() => setInstructionsViewMode("split")}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                instructionsViewMode === "split"
                  ? "bg-white text-amber-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>Chart + Steps</span>
            </button>
            <button
              id="view-mode-chart"
              type="button"
              onClick={() => setInstructionsViewMode("chart")}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                instructionsViewMode === "chart"
                  ? "bg-amber-600 text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Grid2X2 className="w-3.5 h-3.5" />
              <span>Symbol Chart</span>
            </button>
          </div>
        </div>

        {/* Visual Symbol Chart Panel (shown in 'chart' or 'split' mode) */}
        {(instructionsViewMode === "chart" || instructionsViewMode === "split") && activeSectionChart && (
          <div className="space-y-3" id="pattern-symbol-chart-panel">
            {pattern.sections.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-1 whitespace-nowrap">
                  Chart Section:
                </span>
                {pattern.sections.map((sec, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActiveChartSectionIdx(idx);
                      setChartLayoutOverride("auto");
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                      safeChartSectionIdx === idx
                        ? "bg-amber-600 text-white border-amber-600"
                        : "bg-white text-slate-700 border-slate-200 hover:border-amber-300 hover:bg-amber-50/50"
                    }`}
                  >
                    {idx + 1}. {sec.sectionName}
                  </button>
                ))}
              </div>
            )}

            <CrochetSymbolChart
              chart={activeSectionChart}
              terminology={terminology}
              completedSteps={completedSteps}
              onToggleStep={toggleStep}
              highlightedStepId={voiceHighlightedStepId}
              layoutOverride={chartLayoutOverride}
              onChangeLayoutOverride={setChartLayoutOverride}
              compact={instructionsViewMode === "split"}
            />
          </div>
        )}

        {/* Written Step-by-Step Sections (shown in 'steps' or 'split' mode) */}
        {(instructionsViewMode === "steps" || instructionsViewMode === "split") &&
          pattern.sections.map((section, secIdx) => {
          const sectionStepIds = section.steps.map((_, stepIdx) => `${secIdx}-${stepIdx}`);
          const sectionCompletedCount = sectionStepIds.filter((id) => completedSteps.includes(id)).length;
          const isSectionComplete = sectionCompletedCount === section.steps.length;

          return (
            <div
              key={secIdx}
              id={`section-${secIdx}`}
              className={`bg-white border rounded-3xl p-5 sm:p-6 shadow-xs transition-all ${
                lastVoiceEdit?.target === `section-${secIdx}`
                  ? "border-emerald-400 ring-4 ring-emerald-200/70"
                  : isSectionComplete
                  ? "border-emerald-300 bg-emerald-50/20"
                  : "border-slate-200"
              }`}
            >
              <div className="flex items-center justify-between flex-wrap gap-2 mb-4 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-900 font-bold text-xs flex items-center justify-center tabular-nums">
                    {secIdx + 1}
                  </span>
                  <h3 className="font-bold text-slate-900 text-base sm:text-lg">{section.sectionName}</h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveChartSectionIdx(secIdx);
                      setChartLayoutOverride("auto");
                      if (instructionsViewMode === "steps") {
                        setInstructionsViewMode("split");
                      }
                      const chartEl = document.getElementById("pattern-symbol-chart-panel");
                      if (chartEl) {
                        chartEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
                      }
                    }}
                    className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border transition-colors whitespace-nowrap ${
                      safeChartSectionIdx === secIdx && instructionsViewMode !== "steps"
                        ? "bg-amber-50 border-amber-300 text-amber-900"
                        : "bg-white border-slate-200 text-slate-600 hover:border-amber-300 hover:text-amber-800"
                    }`}
                  >
                    <Grid2X2 className="w-3.5 h-3.5" />
                    <span>Chart Section</span>
                  </button>

                  <span className="text-xs font-semibold text-slate-600 tabular-nums whitespace-nowrap">
                    {sectionCompletedCount}/{section.steps.length} Complete
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                {section.steps.map((step, stepIdx) => {
                  const stepId = `${secIdx}-${stepIdx}`;
                  const isChecked = completedSteps.includes(stepId);
                  const isVoiceHighlighted = lastVoiceEdit?.target === `step-${stepId}`;

                  return (
                    <div
                      key={stepIdx}
                      id={`step-${stepId}`}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl border transition-all ${
                        isVoiceHighlighted
                          ? "bg-emerald-50/70 border-emerald-400 ring-2 ring-emerald-300/70"
                          : isChecked
                          ? "bg-slate-50/80 border-slate-200 opacity-60"
                          : "bg-white border-slate-200/80 hover:border-amber-300 hover:bg-amber-50/20"
                      }`}
                    >
                      <div
                        onClick={() => toggleStep(stepId)}
                        className="flex items-start gap-3 cursor-pointer flex-1"
                      >
                        <div className="mt-0.5 shrink-0">
                          {isChecked ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          ) : (
                            <Circle className="w-5 h-5 text-slate-300 hover:text-amber-500" />
                          )}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${
                                isChecked
                                  ? "bg-slate-200 text-slate-600 line-through"
                                  : "bg-amber-100 text-amber-900"
                              }`}
                            >
                              {step.stepNumber}
                            </span>
                            {step.stitchCount && (
                              <span className="text-xs font-medium text-slate-500 italic">
                                ({step.stitchCount})
                              </span>
                            )}
                          </div>
                          <p
                            className={`text-sm mt-1 leading-relaxed ${
                              isChecked ? "text-slate-400 line-through" : "text-slate-800 font-medium"
                            }`}
                          >
                            {step.instruction}
                          </p>
                        </div>
                      </div>

                      {/* Step Actions: Ask Doctor */}
                      {onAskDoctorForStep && (
                        <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                          <button
                            onClick={() => onAskDoctorForStep(step.instruction, pattern.title)}
                            className="flex items-center gap-1 text-xs text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200/80 px-2.5 py-1 rounded-lg transition-colors font-medium"
                            title="Ask AI to explain or troubleshoot this exact step"
                          >
                            <HelpCircle className="w-3.5 h-3.5" />
                            <span>Explain Step</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Assembly & Finishing notes if available */}
      {pattern.assemblyAndFinishing && pattern.assemblyAndFinishing.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs">
          <h3 className="font-bold text-slate-900 text-base mb-3 flex items-center gap-2">
            <span>🪡</span> Assembly & Finishing Instructions
          </h3>
          <div className="space-y-2">
            {pattern.assemblyAndFinishing.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                <span className="font-bold text-amber-700">{idx + 1}.</span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Scratchpad Project Notes */}
      <div
        id="notes"
        className={`bg-white border rounded-3xl p-6 shadow-xs space-y-3 transition-all ${
          lastVoiceEdit?.target === "notes"
            ? "border-emerald-400 ring-4 ring-emerald-200/70"
            : "border-slate-200"
        }`}
      >
        <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
          <span>📝</span> My Project Scratchpad & Measurements
        </h3>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => handleNotesChange(e.target.value)}
          placeholder="Record notes here (e.g., 'Using 4.5mm hook instead of 5.0mm', 'Started sleeve on Oct 12', 'Yarn lot #402'). Saved automatically."
          className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white resize-y"
        />
      </div>

      {/* Celebration Modal / Banner when completed */}
      {showCelebration && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-2xl border border-amber-300 animate-in fade-in zoom-in duration-200">
            <div className="w-16 h-16 rounded-3xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-4 text-3xl shadow-xs">
              🎉
            </div>
            <h3 className="text-2xl font-black text-slate-900">Congratulations!</h3>
            <p className="text-sm text-slate-600 mt-2">
              You completed all steps for <span className="font-bold text-slate-900">{pattern.title}</span>!
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                onClick={() => setShowCelebration(false)}
                className="w-full py-3 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-sm transition-colors shadow-xs"
              >
                Keep Project Saved
              </button>
              <button
                onClick={() => {
                  setShowCelebration(false);
                  onBack();
                }}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition-colors"
              >
                Explore More Patterns
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Export Progress as PDF / Print Settings Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                  <FileDown className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">Export Project Progress</h3>
                  <p className="text-xs text-slate-500">Save as PDF or print a clean working document</p>
                </div>
              </div>
              <button
                onClick={() => setShowExportModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Browser PDF Notice / Guide */}
            <div className="my-4 p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs space-y-1 text-amber-950">
              <div className="font-bold flex items-center gap-1.5 text-amber-900">
                <Printer className="w-4 h-4 text-amber-700" />
                <span>Browser Print & Save as PDF Utility</span>
              </div>
              <p className="leading-relaxed text-amber-900/90 text-2xs">
                When your browser's print dialog opens, set <strong>Destination</strong> to <strong>"Save as PDF"</strong> to save this progress document to your computer or phone. You can also send directly to a printer for hard-copy sofa crocheting!
              </p>
            </div>

            {/* Document Contents Configuration */}
            <div className="space-y-3 my-4">
              <span className="text-xs font-bold text-slate-800 block">Customize Document Contents:</span>

              <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs">
                <span className="font-medium text-slate-800">Current Row Counters Snapshot</span>
                <input
                  type="checkbox"
                  checked={exportOptions.includeCounters}
                  onChange={(e) => setExportOptions({ ...exportOptions, includeCounters: e.target.checked })}
                  className="w-4 h-4 accent-amber-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs">
                <span className="font-medium text-slate-800">Materials & Yarn Checklist (with check status)</span>
                <input
                  type="checkbox"
                  checked={exportOptions.includeMaterials}
                  onChange={(e) => setExportOptions({ ...exportOptions, includeMaterials: e.target.checked })}
                  className="w-4 h-4 accent-amber-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs">
                <span className="font-medium text-slate-800">My Project Scratchpad Notes & Measurements</span>
                <input
                  type="checkbox"
                  checked={exportOptions.includeNotes}
                  onChange={(e) => setExportOptions({ ...exportOptions, includeNotes: e.target.checked })}
                  className="w-4 h-4 accent-amber-600 rounded"
                />
              </label>

              <div className="p-2.5 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-800">Step-by-Step Instructions</span>
                  <input
                    type="checkbox"
                    checked={exportOptions.includeSteps}
                    onChange={(e) => setExportOptions({ ...exportOptions, includeSteps: e.target.checked })}
                    className="w-4 h-4 accent-amber-600 rounded"
                  />
                </div>

                {exportOptions.includeSteps && (
                  <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center gap-3 text-2xs">
                    <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 font-medium">
                      <input
                        type="radio"
                        name="stepsFilter"
                        checked={exportOptions.stepsFilter === "all"}
                        onChange={() => setExportOptions({ ...exportOptions, stepsFilter: "all" })}
                        className="accent-amber-600"
                      />
                      <span>All Steps (with completion checkmarks)</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 font-medium">
                      <input
                        type="radio"
                        name="stepsFilter"
                        checked={exportOptions.stepsFilter === "remaining"}
                        onChange={() => setExportOptions({ ...exportOptions, stepsFilter: "remaining" })}
                        className="accent-amber-600"
                      />
                      <span>Remaining Steps Only ({totalStepsCount - completedStepsCount} left)</span>
                    </label>
                  </div>
                )}
              </div>

              <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs">
                <span className="font-medium text-slate-800">Visual CYC Stitch Symbol Chart Diagram</span>
                <input
                  type="checkbox"
                  checked={exportOptions.includeSymbolChart}
                  onChange={(e) =>
                    setExportOptions({ ...exportOptions, includeSymbolChart: e.target.checked })
                  }
                  className="w-4 h-4 accent-amber-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs">
                <span className="font-medium text-slate-800">Designer Tips & Terminology Abbreviations</span>
                <input
                  type="checkbox"
                  checked={exportOptions.includeDesignerNotes}
                  onChange={(e) =>
                    setExportOptions({
                      ...exportOptions,
                      includeDesignerNotes: e.target.checked,
                      includeAbbreviations: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-amber-600 rounded"
                />
              </label>
            </div>

            {/* Live Snapshot summary */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3 text-xs space-y-1 text-slate-600">
              <div className="flex items-center justify-between font-bold text-slate-900">
                <span>{pattern.title}</span>
                <span className="text-amber-700 font-black">{progressPercent}% Done</span>
              </div>
              <div className="text-2xs text-slate-500">
                {completedStepsCount} of {totalStepsCount} steps completed • Hook: {pattern.hook} • {counters.map((c) => `${c.name}: ${c.current}`).join(", ")}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  handleExportPdf();
                }}
                className="flex items-center gap-2 px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs transition-colors shadow-xs"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Save as PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>

    {/* DEDICATED PRINTABLE DOCUMENT (Exclusively visible in browser print / Save-as-PDF preview) */}
    <div className="hidden print:block text-slate-900 bg-white p-2 text-xs">
      {/* Document Header */}
      <div className="border-b-2 border-slate-900 pb-3 mb-4 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          {previewPhotoUrl && (
            <img
              src={previewPhotoUrl}
              alt={pattern.title}
              className="w-20 h-16 object-cover rounded-lg border border-slate-300 shrink-0"
            />
          )}
          <div>
            <div className="text-2xs uppercase tracking-widest font-black text-amber-800">
              Crochet Haven • Project Progress Report
            </div>
            <h1 className="text-2xl font-black text-slate-950 mt-1 tracking-tight">
              {pattern.title}
            </h1>
            {pattern.subtitle && (
              <p className="text-xs text-slate-600 mt-0.5">{pattern.subtitle}</p>
            )}
          </div>
        </div>
        <div className="text-right text-xs text-slate-600">
          <div className="font-bold text-slate-900">
            {completedStepsCount === totalStepsCount && totalStepsCount > 0 ? "STATUS: COMPLETED" : "STATUS: IN PROGRESS"}
          </div>
          <div>Date: {new Date().toLocaleDateString(undefined, { dateStyle: "medium" })}</div>
          <div className="font-mono text-2xs">{terminology} Terminology</div>
        </div>
      </div>

      {/* Quick Specifications Bar */}
      <div className="grid grid-cols-4 gap-2 text-xs border border-slate-300 rounded-xl p-2.5 mb-4 bg-slate-50 print-avoid-break">
        <div>
          <span className="text-slate-500 block text-2xs uppercase font-bold">Category</span>
          <span className="font-bold text-slate-900">{pattern.category}</span>
        </div>
        <div>
          <span className="text-slate-500 block text-2xs uppercase font-bold">Difficulty</span>
          <span className="font-bold text-slate-900">{pattern.difficulty}</span>
        </div>
        <div>
          <span className="text-slate-500 block text-2xs uppercase font-bold">Hook Size</span>
          <span className="font-bold text-slate-900">{activeProject?.hookUsed || pattern.hook}</span>
        </div>
        <div>
          <span className="text-slate-500 block text-2xs uppercase font-bold">Estimated Time</span>
          <span className="font-bold text-slate-900">{pattern.estimatedTime}</span>
        </div>
        {pattern.gauge && (
          <div className="col-span-2 mt-1 pt-1 border-t border-slate-200">
            <span className="text-slate-500 block text-2xs uppercase font-bold">Gauge</span>
            <span className="text-slate-800 text-2xs">{pattern.gauge}</span>
          </div>
        )}
        {pattern.finishedSize && (
          <div className="col-span-2 mt-1 pt-1 border-t border-slate-200">
            <span className="text-slate-500 block text-2xs uppercase font-bold">Finished Dimensions</span>
            <span className="text-slate-800 text-2xs">{pattern.finishedSize}</span>
          </div>
        )}
      </div>

      {/* Progress Metrics Bar */}
      <div className="border border-slate-300 rounded-xl p-3 mb-4 bg-slate-50 print-avoid-break">
        <div className="flex items-center justify-between text-xs font-bold text-slate-800 mb-1.5">
          <span>Step Completion Progress</span>
          <span className="font-black text-slate-900">
            {completedStepsCount} of {totalStepsCount} Steps Completed ({progressPercent}%)
          </span>
        </div>
        <div className="w-full h-3 bg-slate-200 border border-slate-400 rounded-full overflow-hidden p-0.5">
          <div
            className="h-full bg-slate-800 rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Row Counters Snapshot */}
      {exportOptions.includeCounters && counters.length > 0 && (
        <div className="mb-4 print-avoid-break">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
            Row Counters Status (at time of export)
          </h2>
          <div className="grid grid-cols-3 gap-3">
            {counters.map((c) => (
              <div key={c.id} className="border border-slate-300 rounded-xl p-2.5 text-center bg-slate-50">
                <span className="text-2xs font-bold text-slate-600 block truncate">{c.name}</span>
                <span className="text-2xl font-black font-mono text-slate-900 my-0.5 block">{c.current}</span>
                <span className="text-3xs text-slate-400 uppercase">Current Count</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Materials & Supplies */}
      {exportOptions.includeMaterials && (
        <div className="mb-4 print-avoid-break">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
            Materials & Notions Checklist
          </h2>
          <div className="space-y-1">
            {pattern.materials.map((mat, idx) => {
              const isChecked = checkedMaterials.includes(idx);
              return (
                <div key={idx} className="flex items-start gap-2 text-xs py-0.5">
                  <span className="font-mono font-bold text-slate-900 w-5">
                    {isChecked ? "[✓]" : "[  ]"}
                  </span>
                  <span className={isChecked ? "line-through text-slate-500" : "text-slate-800"}>
                    {mat} {isChecked ? "(Prepared)" : ""}
                  </span>
                </div>
              );
            })}
          </div>
          {pattern.notions && pattern.notions.length > 0 && (
            <div className="mt-2 text-2xs text-slate-600 border-t border-slate-200 pt-1.5">
              <strong className="text-slate-800">Notions & Tools:</strong> {pattern.notions.join(" • ")}
            </div>
          )}
        </div>
      )}

      {/* Scratchpad Project Notes */}
      {exportOptions.includeNotes && notes.trim() && (
        <div className="mb-4 print-avoid-break">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
            Crafter's Scratchpad & Personal Notes
          </h2>
          <div className="p-2.5 border border-amber-300 bg-amber-50/50 rounded-xl text-xs text-slate-800 whitespace-pre-wrap">
            {notes}
          </div>
        </div>
      )}

      {/* Designer Notes & Abbreviations */}
      {exportOptions.includeDesignerNotes && pattern.designerNotes && pattern.designerNotes.length > 0 && (
        <div className="mb-4 print-avoid-break">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
            Designer Tips & Techniques
          </h2>
          <ul className="list-disc list-inside space-y-0.5 text-xs text-slate-700">
            {pattern.designerNotes.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      {exportOptions.includeAbbreviations && pattern.abbreviations && pattern.abbreviations.length > 0 && (
        <div className="mb-4 print-avoid-break">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
            Abbreviations Key ({terminology} Terms)
          </h2>
          <div className="flex flex-wrap gap-2 text-2xs text-slate-700">
            {pattern.abbreviations.map((abbr, idx) => (
              <span key={idx} className="border border-slate-300 rounded px-1.5 py-0.5 bg-slate-50">
                <strong>{abbr.abbr}:</strong> {abbr.meaning}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Printable Visual CYC Symbol Chart */}
      {exportOptions.includeSymbolChart && activeSectionChart && (
        <div className="mb-4 print-avoid-break">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
            Visual CYC Stitch Symbol Chart — {activeSectionChart.title}
          </h2>
          <CrochetSymbolChart
            chart={activeSectionChart}
            terminology={terminology}
            completedSteps={completedSteps}
            printMode
          />
        </div>
      )}

      {/* Instructions */}
      {exportOptions.includeSteps && (
        <div className="mb-4">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-3">
            Pattern Instructions {exportOptions.stepsFilter === "remaining" ? "(Remaining Steps Only)" : "(Step Checklist)"}
          </h2>

          {pattern.sections.map((sec, secIdx) => {
            const displayedSteps = sec.steps.filter((_, stepIdx) => {
              if (exportOptions.stepsFilter === "remaining") {
                return !completedSteps.includes(`${secIdx}-${stepIdx}`);
              }
              return true;
            });

            if (displayedSteps.length === 0 && exportOptions.stepsFilter === "remaining") {
              return null;
            }

            return (
              <div key={secIdx} className="mb-4 print-avoid-break">
                <div className="bg-slate-100 border border-slate-300 px-2.5 py-1 rounded-lg text-xs font-bold text-slate-900 mb-2 flex items-center justify-between">
                  <span>Section {secIdx + 1}: {sec.sectionName}</span>
                </div>

                <div className="space-y-1.5 pl-1">
                  {sec.steps.map((st, stepIdx) => {
                    const stepId = `${secIdx}-${stepIdx}`;
                    const isStepCompleted = completedSteps.includes(stepId);

                    if (exportOptions.stepsFilter === "remaining" && isStepCompleted) {
                      return null;
                    }

                    return (
                      <div
                        key={stepIdx}
                        className="flex items-start gap-2 text-xs py-1 border-b border-slate-100 print-avoid-break"
                      >
                        <span className="font-mono font-bold text-slate-900 shrink-0 w-6">
                          {isStepCompleted ? "[✓]" : "[  ]"}
                        </span>
                        <div className="flex-1">
                          <span className="font-bold text-slate-900 mr-1.5">{st.stepNumber}:</span>
                          <span className={isStepCompleted ? "text-slate-500 line-through" : "text-slate-900"}>
                            {st.instruction}
                          </span>
                          {st.stitchCount && (
                            <span className="text-slate-500 font-mono text-2xs ml-1">
                              ({st.stitchCount})
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Assembly & Finishing */}
      {exportOptions.includeAssembly && pattern.assemblyAndFinishing && pattern.assemblyAndFinishing.length > 0 && (
        <div className="mb-4 print-avoid-break">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
            Assembly & Finishing
          </h2>
          <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700">
            {pattern.assemblyAndFinishing.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ol>
        </div>
      )}

      {/* Document Footer */}
      <div className="border-t border-slate-300 pt-2 text-center text-3xs text-slate-500 print-avoid-break">
        Crochet Haven Studio • Printed/Saved using browser PDF print utility • Keep crocheting with joy!
      </div>
    </div>
  </>
  );
};
