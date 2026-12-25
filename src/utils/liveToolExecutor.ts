import {
  ActiveProject,
  CrochetPattern,
  PatternSection,
  RowCounterState,
  SkillLevel,
  TerminologyType,
  YarnStashItem,
} from "../types";
import { SAMPLE_PATTERNS } from "../data/crochetKnowledge";

export type AppNavTab =
  | "academy"
  | "patterns"
  | "ai-designer"
  | "stash-matchmaker"
  | "doctor"
  | "calculators"
  | "projects";

export interface LiveAppSnapshot {
  terminology: TerminologyType;
  activeTab: AppNavTab;
  activePattern: CrochetPattern | null;
  activeProject: ActiveProject | undefined;
  projects: ActiveProject[];
  customPatterns: CrochetPattern[];
  yarnStash: YarnStashItem[];
}

export interface LiveMutationCallbacks {
  setTerminology: (t: TerminologyType) => void;
  setActiveTab: (tab: AppNavTab) => void;
  setActivePattern: (p: CrochetPattern | null) => void;
  setActiveProject: (proj: ActiveProject | undefined) => void;
  upsertProject: (proj: ActiveProject) => void;
  updatePatternLive: (updatedPattern: CrochetPattern, updatedProject?: ActiveProject) => void;
  setOpenTrackerWithExport: (open: boolean) => void;
  addStashItem: (item: YarnStashItem) => void;
  updateStashList: (next: YarnStashItem[]) => void;
}

export interface ToolExecutionOutcome {
  response: Record<string, any>;
  summary: string;
  status: "success" | "error";
  highlightTarget?: string;
}

function ensureActiveProject(
  pattern: CrochetPattern,
  existing?: ActiveProject
): ActiveProject {
  if (existing) {
    return {
      ...existing,
      title: pattern.title,
      category: pattern.category,
      patternId: pattern.id,
      patternData: pattern,
      hookUsed: existing.hookUsed || pattern.hook,
      lastWorkedOn: new Date().toISOString(),
    };
  }
  return {
    id: `proj-${pattern.id || Date.now()}`,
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
}

function findSectionIndex(
  sections: PatternSection[],
  sectionIndex?: number,
  sectionName?: string
): number {
  if (
    typeof sectionIndex === "number" &&
    sectionIndex >= 0 &&
    sectionIndex < sections.length
  ) {
    return sectionIndex;
  }
  if (sectionName) {
    const q = sectionName.toLowerCase().trim();
    const exact = sections.findIndex((s) => s.sectionName.toLowerCase() === q);
    if (exact >= 0) return exact;
    const partial = sections.findIndex((s) => s.sectionName.toLowerCase().includes(q));
    if (partial >= 0) return partial;
  }
  return 0;
}

function findStepIndex(
  section: PatternSection,
  stepIndex?: number,
  stepNumber?: string
): number {
  if (
    typeof stepIndex === "number" &&
    stepIndex >= 0 &&
    stepIndex < section.steps.length
  ) {
    return stepIndex;
  }
  if (stepNumber) {
    const q = stepNumber.toLowerCase().trim();
    const exact = section.steps.findIndex((s) => s.stepNumber.toLowerCase() === q);
    if (exact >= 0) return exact;
    const partial = section.steps.findIndex((s) =>
      s.stepNumber.toLowerCase().includes(q)
    );
    if (partial >= 0) return partial;
    // Try matching just a number like "3" -> "Rnd 3" or "Row 3"
    const numMatch = q.match(/\d+/);
    if (numMatch) {
      const n = numMatch[0];
      const byNum = section.steps.findIndex((s) => {
        const m = s.stepNumber.match(/\d+/);
        return m && m[0] === n;
      });
      if (byNum >= 0) return byNum;
    }
  }
  return -1;
}

function countTotalSteps(pattern: CrochetPattern): number {
  return pattern.sections.reduce((acc, sec) => acc + sec.steps.length, 0);
}

export function executeLiveVoiceTool(
  toolName: string,
  args: Record<string, any> = {},
  snapshot: LiveAppSnapshot,
  cb: LiveMutationCallbacks
): ToolExecutionOutcome {
  try {
    // 1. Terminology Switch
    if (toolName === "set_terminology") {
      const nextTerm: TerminologyType =
        String(args.terminology || "").toUpperCase() === "UK" ? "UK" : "US";
      cb.setTerminology(nextTerm);
      return {
        status: "success",
        summary: `Switched crochet terminology to ${nextTerm} terms`,
        response: { success: true, terminology: nextTerm },
      };
    }

    // 2. Switch / Open Project / Navigate / Export PDF
    if (toolName === "switch_or_open_project") {
      const action = String(args.action || "open_project");
      const query = String(args.query || "").trim();

      if (action === "export_pdf") {
        if (!snapshot.activePattern) {
          if (snapshot.projects.length > 0) {
            const firstProj = snapshot.projects[0];
            const pat =
              firstProj.patternData ||
              [...SAMPLE_PATTERNS, ...snapshot.customPatterns].find(
                (p) => p.id === firstProj.patternId
              );
            if (pat) {
              cb.setActivePattern(pat);
              cb.setActiveProject(firstProj);
              cb.setOpenTrackerWithExport(true);
              return {
                status: "success",
                summary: `Opened PDF Export for "${pat.title}"`,
                response: { success: true, message: `Opened PDF export modal for ${pat.title}.` },
              };
            }
          }
          return {
            status: "error",
            summary: "No active pattern open to export",
            response: { success: false, error: "No pattern is currently open to export." },
          };
        }
        cb.setOpenTrackerWithExport(true);
        return {
          status: "success",
          summary: `Opened PDF Export dialog for "${snapshot.activePattern.title}"`,
          response: { success: true, message: "Opened the Export Progress (PDF) dialog." },
        };
      }

      if (action === "navigate_tab") {
        const validTabs: AppNavTab[] = [
          "academy",
          "patterns",
          "ai-designer",
          "stash-matchmaker",
          "doctor",
          "calculators",
          "projects",
        ];
        const lower = query.toLowerCase();
        const matchedTab =
          validTabs.find((t) => t === lower) ||
          (lower.includes("stitch") || lower.includes("learn") || lower.includes("academy")
            ? "academy"
            : lower.includes("doctor") || lower.includes("help") || lower.includes("fix")
            ? "doctor"
            : lower.includes("calc") || lower.includes("tool") || lower.includes("gauge")
            ? "calculators"
            : lower.includes("stash") && lower.includes("match")
            ? "stash-matchmaker"
            : lower.includes("project") || lower.includes("wip") || lower.includes("stash")
            ? "projects"
            : lower.includes("ai") || lower.includes("design") || lower.includes("studio")
            ? "ai-designer"
            : "patterns");

        cb.setActivePattern(null);
        cb.setOpenTrackerWithExport(false);
        cb.setActiveTab(matchedTab);
        return {
          status: "success",
          summary: `Navigated to ${matchedTab.replace("-", " ")}`,
          response: { success: true, activeTab: matchedTab },
        };
      }

      // Default: open_project
      const q = query.toLowerCase();
      // First look in active/saved projects
      const matchedProj = snapshot.projects.find((p) =>
        p.title.toLowerCase().includes(q)
      );
      if (matchedProj) {
        const pat =
          matchedProj.patternData ||
          [...SAMPLE_PATTERNS, ...snapshot.customPatterns].find(
            (p) => p.id === matchedProj.patternId
          );
        if (pat) {
          cb.setOpenTrackerWithExport(false);
          cb.setActiveProject(matchedProj);
          cb.setActivePattern(pat);
          return {
            status: "success",
            summary: `Opened project "${pat.title}"`,
            response: {
              success: true,
              title: pat.title,
              completedSteps: matchedProj.completedStepIds.length,
              totalSteps: countTotalSteps(pat),
              counters: matchedProj.counters,
            },
          };
        }
      }

      // Next look in library + custom patterns
      const allPatterns = [...snapshot.customPatterns, ...SAMPLE_PATTERNS];
      const matchedPat = allPatterns.find(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
      if (matchedPat) {
        const existing = snapshot.projects.find(
          (p) => p.patternId === matchedPat.id || p.title === matchedPat.title
        );
        const proj = ensureActiveProject(matchedPat, existing);
        cb.setOpenTrackerWithExport(false);
        cb.upsertProject(proj);
        cb.setActiveProject(proj);
        cb.setActivePattern(matchedPat);
        return {
          status: "success",
          summary: `Opened pattern "${matchedPat.title}"`,
          response: {
            success: true,
            title: matchedPat.title,
            hook: matchedPat.hook,
            sections: matchedPat.sections.map((s) => s.sectionName),
          },
        };
      }

      return {
        status: "error",
        summary: `Could not find a pattern or project matching "${query}"`,
        response: {
          success: false,
          error: `No saved project or library pattern matched "${query}". Available patterns: ${allPatterns
            .map((p) => p.title)
            .join(", ")}.`,
        },
      };
    }

    // 3. Yarn Stash Management
    if (toolName === "manage_yarn_stash") {
      const action = String(args.action || "add");
      if (action === "add") {
        const skeins = Number(args.skeins) || 1;
        const newItem: YarnStashItem = {
          id: `stash-${Date.now()}`,
          brand: String(args.brand || "Custom Yarn"),
          colorway: String(args.colorway || "Assorted"),
          colorHex: "#d97706",
          weightCategory: Number(args.weightCategory) || 4,
          weightName: String(args.weightName || "Worsted"),
          fiber: String(args.fiber || "Acrylic / Cotton Blend"),
          skeinsTotal: skeins,
          skeinsRemaining: skeins,
          notes: args.notes ? String(args.notes) : undefined,
        };
        cb.addStashItem(newItem);
        return {
          status: "success",
          summary: `Added ${skeins} skein(s) of ${newItem.brand} (${newItem.colorway}) to Yarn Stash`,
          response: { success: true, item: newItem },
        };
      }

      const brandQ = String(args.brand || "").toLowerCase();
      const colorQ = String(args.colorway || "").toLowerCase();
      const idx = snapshot.yarnStash.findIndex(
        (y) =>
          (brandQ && y.brand.toLowerCase().includes(brandQ)) ||
          (colorQ && y.colorway.toLowerCase().includes(colorQ))
      );

      if (idx < 0) {
        return {
          status: "error",
          summary: "Could not find matching yarn in stash",
          response: {
            success: false,
            error: "Could not find a matching yarn in your stash.",
          },
        };
      }

      const target = snapshot.yarnStash[idx];
      if (action === "remove") {
        const next = snapshot.yarnStash.filter((_, i) => i !== idx);
        cb.updateStashList(next);
        return {
          status: "success",
          summary: `Removed ${target.brand} (${target.colorway}) from stash`,
          response: { success: true, removed: target.brand },
        };
      }

      const amt = Number(args.skeins ?? 1);
      const nextRem =
        action === "use_skeins"
          ? Math.max(0, target.skeinsRemaining - amt)
          : Math.max(0, amt);
      const next = snapshot.yarnStash.map((item, i) =>
        i === idx
          ? {
              ...item,
              skeinsRemaining: nextRem,
              skeinsTotal: Math.max(item.skeinsTotal, nextRem),
              notes: args.notes ? String(args.notes) : item.notes,
            }
          : item
      );
      cb.updateStashList(next);
      return {
        status: "success",
        summary: `Updated ${target.brand} (${target.colorway}) to ${nextRem} skein(s) remaining`,
        response: {
          success: true,
          brand: target.brand,
          colorway: target.colorway,
          skeinsRemaining: nextRem,
        },
      };
    }

    // All remaining tools operate on the active pattern / project!
    // If no active pattern is open, auto-open the most recent active project so voice changes still work seamlessly!
    let pattern = snapshot.activePattern;
    let project = snapshot.activeProject;

    if (!pattern && snapshot.projects.length > 0) {
      const recent = snapshot.projects[0];
      const pat =
        recent.patternData ||
        [...snapshot.customPatterns, ...SAMPLE_PATTERNS].find(
          (p) => p.id === recent.patternId
        );
      if (pat) {
        pattern = pat;
        project = recent;
        cb.setActivePattern(pat);
        cb.setActiveProject(recent);
      }
    }

    if (!pattern) {
      return {
        status: "error",
        summary: "No active pattern open",
        response: {
          success: false,
          error:
            "No pattern is currently open. Ask me to open one of your patterns or design a new one first!",
        },
      };
    }

    const activeProj = ensureActiveProject(pattern, project);

    // 4. Row Counter Updates
    if (toolName === "update_row_counter") {
      const action = String(args.action || "increment");
      const amount = typeof args.amount === "number" ? args.amount : 1;
      const counterNameQ = String(args.counterName || "").toLowerCase().trim();
      let counters: RowCounterState[] = [...activeProj.counters];

      if (counters.length === 0) {
        counters = [{ id: "main-counter", name: "Main Row / Round", current: 0 }];
      }

      if (action === "add") {
        const name = String(args.newName || args.counterName || `Counter ${counters.length + 1}`);
        const newCounter: RowCounterState = {
          id: `counter-${Date.now()}`,
          name,
          current: typeof args.amount === "number" ? Math.max(0, args.amount) : 0,
          target: typeof args.targetCount === "number" ? args.targetCount : undefined,
        };
        const nextCounters = [...counters, newCounter];
        const nextProj: ActiveProject = { ...activeProj, counters: nextCounters };
        cb.upsertProject(nextProj);
        cb.setActiveProject(nextProj);
        return {
          status: "success",
          summary: `Added row counter "${name}" (at ${newCounter.current})`,
          highlightTarget: `counter-${newCounter.id}`,
          response: { success: true, counter: newCounter, allCounters: nextCounters },
        };
      }

      let targetIdx = 0;
      if (counterNameQ) {
        const found = counters.findIndex((c) =>
          c.name.toLowerCase().includes(counterNameQ)
        );
        if (found >= 0) targetIdx = found;
      }

      const target = counters[targetIdx];

      if (action === "remove") {
        if (counters.length <= 1) {
          return {
            status: "error",
            summary: "Cannot remove the only remaining counter",
            response: { success: false, error: "At least one counter must remain." },
          };
        }
        const nextCounters = counters.filter((_, i) => i !== targetIdx);
        const nextProj: ActiveProject = { ...activeProj, counters: nextCounters };
        cb.upsertProject(nextProj);
        cb.setActiveProject(nextProj);
        return {
          status: "success",
          summary: `Removed counter "${target.name}"`,
          highlightTarget: "counters",
          response: { success: true, removed: target.name, allCounters: nextCounters },
        };
      }

      const updated: RowCounterState = { ...target };
      let summary = "";

      if (action === "increment") {
        updated.current = Math.max(0, target.current + amount);
        summary = `${updated.name} increased to ${updated.current}`;
      } else if (action === "decrement") {
        updated.current = Math.max(0, target.current - amount);
        summary = `${updated.name} decreased to ${updated.current}`;
      } else if (action === "set") {
        updated.current = Math.max(0, amount);
        summary = `Set ${updated.name} to ${updated.current}`;
      } else if (action === "reset") {
        updated.current = 0;
        summary = `Reset ${updated.name} to 0`;
      } else if (action === "rename") {
        updated.name = String(args.newName || updated.name);
        summary = `Renamed counter to "${updated.name}"`;
      }

      if (typeof args.targetCount === "number") {
        updated.target = args.targetCount;
      }

      const nextCounters = counters.map((c, i) => (i === targetIdx ? updated : c));
      const nextProj: ActiveProject = { ...activeProj, counters: nextCounters };
      cb.upsertProject(nextProj);
      cb.setActiveProject(nextProj);

      return {
        status: "success",
        summary,
        highlightTarget: `counter-${updated.id}`,
        response: { success: true, counter: updated, allCounters: nextCounters },
      };
    }

    // 5. Toggle Pattern Step Completion
    if (toolName === "toggle_pattern_step") {
      const mode = String(args.mode || "complete_next");
      const allIds: string[] = [];
      pattern.sections.forEach((sec, sIdx) => {
        sec.steps.forEach((_, stIdx) => allIds.push(`${sIdx}-${stIdx}`));
      });

      let nextCompleted = [...activeProj.completedStepIds];
      let summary = "";
      let highlightTarget = "steps";

      if (mode === "complete_next") {
        const nextTodo = allIds.find((id) => !nextCompleted.includes(id));
        if (!nextTodo) {
          return {
            status: "success",
            summary: "All steps are already completed!",
            response: { success: true, message: "Every step in this pattern is already completed!" },
          };
        }
        nextCompleted.push(nextTodo);
        const [sIdx, stIdx] = nextTodo.split("-").map(Number);
        const st = pattern.sections[sIdx]?.steps[stIdx];
        summary = `Marked ${st?.stepNumber || nextTodo} complete`;
        highlightTarget = `step-${nextTodo}`;
      } else if (mode === "undo_last") {
        if (nextCompleted.length === 0) {
          return {
            status: "success",
            summary: "No completed steps to undo",
            response: { success: true, message: "No completed steps to undo." },
          };
        }
        const removed = nextCompleted.pop()!;
        const [sIdx, stIdx] = removed.split("-").map(Number);
        const st = pattern.sections[sIdx]?.steps[stIdx];
        summary = `Unmarked ${st?.stepNumber || removed}`;
        highlightTarget = `step-${removed}`;
      } else if (mode === "set_section") {
        const sIdx = findSectionIndex(pattern.sections, args.sectionIndex, args.sectionName);
        const sec = pattern.sections[sIdx];
        const done = args.completed !== false;
        const secIds = sec.steps.map((_, i) => `${sIdx}-${i}`);
        if (done) {
          nextCompleted = Array.from(new Set([...nextCompleted, ...secIds]));
          summary = `Marked all steps in "${sec.sectionName}" complete`;
        } else {
          nextCompleted = nextCompleted.filter((id) => !secIds.includes(id));
          summary = `Unmarked all steps in "${sec.sectionName}"`;
        }
        highlightTarget = `section-${sIdx}`;
      } else {
        // set_step
        const sIdx = findSectionIndex(pattern.sections, args.sectionIndex, args.sectionName);
        const sec = pattern.sections[sIdx];
        let stIdx = findStepIndex(sec, args.stepIndex, args.stepNumber);
        if (stIdx < 0) stIdx = 0;
        const stepId = `${sIdx}-${stIdx}`;
        const done = args.completed !== false;
        if (done) {
          if (!nextCompleted.includes(stepId)) nextCompleted.push(stepId);
        } else {
          nextCompleted = nextCompleted.filter((id) => id !== stepId);
        }
        const st = sec.steps[stIdx];
        summary = `${done ? "Marked" : "Unmarked"} ${st?.stepNumber || stepId} (${sec.sectionName})`;
        highlightTarget = `step-${stepId}`;
      }

      const total = allIds.length;
      const nextProj: ActiveProject = {
        ...activeProj,
        completedStepIds: nextCompleted,
        status: nextCompleted.length === total && total > 0 ? "Completed" : "In Progress",
      };
      cb.upsertProject(nextProj);
      cb.setActiveProject(nextProj);

      return {
        status: "success",
        summary,
        highlightTarget,
        response: {
          success: true,
          summary,
          completedCount: nextCompleted.length,
          totalSteps: total,
          progressPercent: total > 0 ? Math.round((nextCompleted.length / total) * 100) : 0,
        },
      };
    }

    // 6. Edit Existing Pattern Step Live
    if (toolName === "edit_pattern_step") {
      const sIdx = findSectionIndex(pattern.sections, args.sectionIndex, args.sectionName);
      const sec = pattern.sections[sIdx];
      if (!sec) {
        return {
          status: "error",
          summary: "Section not found",
          response: { success: false, error: "Could not locate that section." },
        };
      }
      const stIdx = findStepIndex(sec, args.stepIndex, args.stepNumber);
      if (stIdx < 0 || !sec.steps[stIdx]) {
        return {
          status: "error",
          summary: "Step not found",
          response: {
            success: false,
            error: `Could not locate that step in "${sec.sectionName}". Available steps: ${sec.steps
              .map((s, i) => `${i}: ${s.stepNumber}`)
              .join(", ")}`,
          },
        };
      }

      const prevStep = sec.steps[stIdx];
      const nextStep = {
        ...prevStep,
        stepNumber: args.newStepNumber ? String(args.newStepNumber) : prevStep.stepNumber,
        instruction: args.newInstruction ? String(args.newInstruction) : prevStep.instruction,
        stitchCount:
          args.newStitchCount !== undefined
            ? String(args.newStitchCount)
            : prevStep.stitchCount,
      };

      const nextSections = pattern.sections.map((section, idx) =>
        idx === sIdx
          ? {
              ...section,
              steps: section.steps.map((st, i) => (i === stIdx ? nextStep : st)),
            }
          : section
      );

      const nextPattern: CrochetPattern = { ...pattern, sections: nextSections };
      const nextProj: ActiveProject = { ...activeProj, patternData: nextPattern };
      cb.updatePatternLive(nextPattern, nextProj);

      return {
        status: "success",
        summary: `Updated ${nextStep.stepNumber} in "${sec.sectionName}"`,
        highlightTarget: `step-${sIdx}-${stIdx}`,
        response: {
          success: true,
          sectionName: sec.sectionName,
          updatedStep: nextStep,
        },
      };
    }

    // 7. Add New Pattern Step Live
    if (toolName === "add_pattern_step") {
      const sIdx = findSectionIndex(pattern.sections, args.sectionIndex, args.sectionName);
      const sec = pattern.sections[sIdx];
      if (!sec) {
        return {
          status: "error",
          summary: "Section not found",
          response: { success: false, error: "Could not find target section." },
        };
      }

      const newStep = {
        stepNumber: String(args.stepNumber || `Step ${sec.steps.length + 1}`),
        instruction: String(args.instruction || ""),
        stitchCount: args.stitchCount ? String(args.stitchCount) : undefined,
      };

      const nextSteps = [...sec.steps];
      let insertedIdx = nextSteps.length;
      if (
        typeof args.insertAtIndex === "number" &&
        args.insertAtIndex >= 0 &&
        args.insertAtIndex <= nextSteps.length
      ) {
        insertedIdx = args.insertAtIndex;
        nextSteps.splice(insertedIdx, 0, newStep);
      } else {
        nextSteps.push(newStep);
      }

      const nextSections = pattern.sections.map((section, idx) =>
        idx === sIdx ? { ...section, steps: nextSteps } : section
      );
      const nextPattern: CrochetPattern = { ...pattern, sections: nextSections };
      const nextProj: ActiveProject = { ...activeProj, patternData: nextPattern };
      cb.updatePatternLive(nextPattern, nextProj);

      return {
        status: "success",
        summary: `Added ${newStep.stepNumber} to "${sec.sectionName}"`,
        highlightTarget: `step-${sIdx}-${insertedIdx}`,
        response: {
          success: true,
          sectionName: sec.sectionName,
          addedStep: newStep,
          newStepCountInSection: nextSteps.length,
        },
      };
    }

    // 8. Remove Pattern Step Live
    if (toolName === "remove_pattern_step") {
      const sIdx = findSectionIndex(pattern.sections, args.sectionIndex, args.sectionName);
      const sec = pattern.sections[sIdx];
      if (!sec) {
        return {
          status: "error",
          summary: "Section not found",
          response: { success: false, error: "Section not found." },
        };
      }
      const stIdx = findStepIndex(sec, args.stepIndex, args.stepNumber);
      if (stIdx < 0 || !sec.steps[stIdx]) {
        return {
          status: "error",
          summary: "Step not found to remove",
          response: { success: false, error: "Step not found." },
        };
      }

      const removed = sec.steps[stIdx];
      const nextSections = pattern.sections.map((section, idx) =>
        idx === sIdx
          ? { ...section, steps: section.steps.filter((_, i) => i !== stIdx) }
          : section
      );

      // Re-index completed step IDs in this section
      const nextCompleted = activeProj.completedStepIds
        .map((id) => {
          const [secI, stepI] = id.split("-").map(Number);
          if (secI !== sIdx) return id;
          if (stepI === stIdx) return null;
          if (stepI > stIdx) return `${secI}-${stepI - 1}`;
          return id;
        })
        .filter((x): x is string => x !== null);

      const nextPattern: CrochetPattern = { ...pattern, sections: nextSections };
      const nextProj: ActiveProject = {
        ...activeProj,
        patternData: nextPattern,
        completedStepIds: nextCompleted,
      };
      cb.updatePatternLive(nextPattern, nextProj);

      return {
        status: "success",
        summary: `Removed ${removed.stepNumber} from "${sec.sectionName}"`,
        highlightTarget: `section-${sIdx}`,
        response: { success: true, removedStep: removed.stepNumber },
      };
    }

    // 9. Add or Rename Section Live
    if (toolName === "add_or_rename_section") {
      const action = String(args.action || "add");
      if (action === "rename") {
        const sIdx = findSectionIndex(pattern.sections, args.sectionIndex, args.sectionName);
        const target = pattern.sections[sIdx];
        if (!target) {
          return {
            status: "error",
            summary: "Section not found",
            response: { success: false, error: "Section not found." },
          };
        }
        const nextName = String(args.newName || target.sectionName);
        const nextSections = pattern.sections.map((s, i) =>
          i === sIdx ? { ...s, sectionName: nextName } : s
        );
        const nextPattern: CrochetPattern = { ...pattern, sections: nextSections };
        const nextProj: ActiveProject = { ...activeProj, patternData: nextPattern };
        cb.updatePatternLive(nextPattern, nextProj);
        return {
          status: "success",
          summary: `Renamed section to "${nextName}"`,
          highlightTarget: `section-${sIdx}`,
          response: { success: true, sectionName: nextName },
        };
      }

      const sectionName = String(args.sectionName || `Section ${pattern.sections.length + 1}`);
      const steps = Array.isArray(args.steps)
        ? args.steps.map((s: any, idx: number) => ({
            stepNumber: String(s.stepNumber || `Row ${idx + 1}`),
            instruction: String(s.instruction || ""),
            stitchCount: s.stitchCount ? String(s.stitchCount) : undefined,
          }))
        : [];
      const nextSections = [...pattern.sections, { sectionName, steps }];
      const nextPattern: CrochetPattern = { ...pattern, sections: nextSections };
      const nextProj: ActiveProject = { ...activeProj, patternData: nextPattern };
      cb.updatePatternLive(nextPattern, nextProj);

      return {
        status: "success",
        summary: `Added new section "${sectionName}" (${steps.length} step${steps.length === 1 ? "" : "s"})`,
        highlightTarget: `section-${nextSections.length - 1}`,
        response: {
          success: true,
          sectionName,
          stepsAdded: steps.length,
        },
      };
    }

    // 10. Edit Pattern / Project Metadata Live
    if (toolName === "edit_pattern_metadata") {
      const validDiffs: SkillLevel[] = ["Beginner", "Easy", "Intermediate", "Advanced"];
      const nextDiff =
        args.difficulty && validDiffs.includes(args.difficulty as SkillLevel)
          ? (args.difficulty as SkillLevel)
          : pattern.difficulty;

      const nextPattern: CrochetPattern = {
        ...pattern,
        title: args.title ? String(args.title) : pattern.title,
        subtitle: args.subtitle !== undefined ? String(args.subtitle) : pattern.subtitle,
        hook: args.hook ? String(args.hook) : pattern.hook,
        difficulty: nextDiff,
        estimatedTime: args.estimatedTime ? String(args.estimatedTime) : pattern.estimatedTime,
        finishedSize: args.finishedSize ? String(args.finishedSize) : pattern.finishedSize,
        gauge: args.gauge ? String(args.gauge) : pattern.gauge,
      };

      const validStatuses = ["In Progress", "Completed", "On Hold"] as const;
      const nextStatus =
        args.status && validStatuses.includes(args.status)
          ? (args.status as ActiveProject["status"])
          : activeProj.status;

      const nextProj: ActiveProject = {
        ...activeProj,
        title: nextPattern.title,
        hookUsed: nextPattern.hook,
        status: nextStatus,
        patternData: nextPattern,
      };
      cb.updatePatternLive(nextPattern, nextProj);

      const changedFields = Object.keys(args).filter((k) => args[k] !== undefined);
      return {
        status: "success",
        summary: `Updated pattern ${changedFields.join(", ")}`,
        highlightTarget: "header",
        response: {
          success: true,
          updatedFields: changedFields,
          title: nextPattern.title,
          hook: nextPattern.hook,
          status: nextProj.status,
        },
      };
    }

    // 11. Update Pattern Lists (materials, notions, designerNotes, assemblyAndFinishing)
    if (toolName === "update_pattern_lists") {
      const listType = String(args.listType || "materials") as
        | "materials"
        | "notions"
        | "designerNotes"
        | "assemblyAndFinishing";
      const action = String(args.action || "add");
      const text = String(args.text || "").trim();

      const currentList = [...(pattern[listType] || [])];
      let summary = "";

      if (action === "add" && text) {
        currentList.push(text);
        summary = `Added item to ${listType}`;
      } else if (action === "remove") {
        let idx = typeof args.index === "number" ? args.index : -1;
        if (idx < 0 && text) {
          idx = currentList.findIndex((item) =>
            item.toLowerCase().includes(text.toLowerCase())
          );
        }
        if (idx >= 0 && idx < currentList.length) {
          const [removed] = currentList.splice(idx, 1);
          summary = `Removed "${removed.slice(0, 40)}" from ${listType}`;
        } else {
          return {
            status: "error",
            summary: `Item not found in ${listType}`,
            response: { success: false, error: `Could not find item to remove in ${listType}.` },
          };
        }
      } else if (action === "replace_item" && text) {
        const idx = typeof args.index === "number" ? args.index : 0;
        if (idx >= 0 && idx < currentList.length) {
          currentList[idx] = text;
          summary = `Updated item #${idx + 1} in ${listType}`;
        }
      }

      const nextPattern: CrochetPattern = {
        ...pattern,
        [listType]: currentList,
      };
      const nextProj: ActiveProject = { ...activeProj, patternData: nextPattern };
      cb.updatePatternLive(nextPattern, nextProj);

      return {
        status: "success",
        summary,
        highlightTarget: listType,
        response: { success: true, listType, count: currentList.length },
      };
    }

    // 12. Update Personal Project Notes
    if (toolName === "update_project_notes") {
      const mode = String(args.mode || "append");
      const text = String(args.text || "").trim();
      let nextNotes = activeProj.notes || "";

      if (mode === "clear") {
        nextNotes = "";
      } else if (mode === "replace") {
        nextNotes = text;
      } else {
        // append
        nextNotes = nextNotes ? `${nextNotes}\n${text}` : text;
      }

      const nextProj: ActiveProject = { ...activeProj, notes: nextNotes };
      cb.upsertProject(nextProj);
      cb.setActiveProject(nextProj);

      return {
        status: "success",
        summary:
          mode === "clear"
            ? "Cleared project scratchpad notes"
            : mode === "replace"
            ? "Updated project scratchpad notes"
            : `Added note: "${text.slice(0, 50)}${text.length > 50 ? "..." : ""}"`,
        highlightTarget: "notes",
        response: { success: true, notes: nextNotes },
      };
    }

    return {
      status: "error",
      summary: `Unknown tool: ${toolName}`,
      response: { success: false, error: `Unhandled tool: ${toolName}` },
    };
  } catch (err: any) {
    return {
      status: "error",
      summary: `Failed: ${err?.message || "Unexpected error"}`,
      response: { success: false, error: err?.message || "Tool execution failed" },
    };
  }
}
