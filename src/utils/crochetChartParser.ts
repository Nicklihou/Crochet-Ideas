import { PatternSection, PatternStep, StitchGuideItem, TerminologyType } from "../types";

export type CrochetSymbolType =
  | "ch"
  | "slst"
  | "sc"
  | "hdc"
  | "dc"
  | "tr"
  | "dtr"
  | "inc"
  | "dec"
  | "dc_inc"
  | "dc2tog"
  | "shell"
  | "tr_shell"
  | "bobble"
  | "cluster"
  | "fpdc"
  | "bpdc"
  | "blo_sc"
  | "blo_hdc"
  | "magic_ring"
  | "ch_arch";

export interface CrochetSymbolMeta {
  type: CrochetSymbolType;
  nameUS: string;
  nameUK: string;
  abbrUS: string;
  abbrUK: string;
  heightUnits: number; // Relative stitch height (ch=0.5, sc=1, hdc=1.4, dc=2, tr=2.6, dtr=3.1)
  widthUnits: number; // Relative horizontal span
  category: "Foundation" | "Basic" | "Tall" | "Shaping" | "Texture" | "Post & Loop";
  description: string;
}

export const CROCHET_SYMBOLS: Record<CrochetSymbolType, CrochetSymbolMeta> = {
  magic_ring: {
    type: "magic_ring",
    nameUS: "Magic Ring",
    nameUK: "Magic Ring",
    abbrUS: "MR",
    abbrUK: "MR",
    heightUnits: 1.0,
    widthUnits: 1.2,
    category: "Foundation",
    description: "Adjustable starting loop pulled tight to eliminate center holes.",
  },
  ch: {
    type: "ch",
    nameUS: "Chain",
    nameUK: "Chain",
    abbrUS: "ch",
    abbrUK: "ch",
    heightUnits: 0.65,
    widthUnits: 0.9,
    category: "Foundation",
    description: "Open oval representing one chain stitch or turning chain.",
  },
  ch_arch: {
    type: "ch_arch",
    nameUS: "Chain Space Arch",
    nameUK: "Chain Space Arch",
    abbrUS: "ch-sp",
    abbrUK: "ch-sp",
    heightUnits: 0.85,
    widthUnits: 1.5,
    category: "Foundation",
    description: "Multi-chain open lace arch or corner chain space.",
  },
  slst: {
    type: "slst",
    nameUS: "Slip Stitch",
    nameUK: "Slip Stitch",
    abbrUS: "sl st",
    abbrUK: "ss",
    heightUnits: 0.45,
    widthUnits: 0.75,
    category: "Foundation",
    description: "Solid dot used to join rounds or travel cleanly across stitches.",
  },
  sc: {
    type: "sc",
    nameUS: "Single Crochet",
    nameUK: "Double Crochet",
    abbrUS: "sc",
    abbrUK: "dc",
    heightUnits: 1.05,
    widthUnits: 1.0,
    category: "Basic",
    description: "Short, dense cross symbol forming tight fabric for amigurumi and bags.",
  },
  hdc: {
    type: "hdc",
    nameUS: "Half Double Crochet",
    nameUK: "Half Treble Crochet",
    abbrUS: "hdc",
    abbrUK: "htr",
    heightUnits: 1.45,
    widthUnits: 1.0,
    category: "Basic",
    description: "Plain T-bar symbol; medium height with soft drape.",
  },
  dc: {
    type: "dc",
    nameUS: "Double Crochet",
    nameUK: "Treble Crochet",
    abbrUS: "dc",
    abbrUK: "tr",
    heightUnits: 2.0,
    widthUnits: 1.0,
    category: "Tall",
    description: "T-bar with one diagonal slash indicating 1 yarn-over.",
  },
  tr: {
    type: "tr",
    nameUS: "Treble Crochet",
    nameUK: "Double Treble Crochet",
    abbrUS: "tr",
    abbrUK: "dtr",
    heightUnits: 2.55,
    widthUnits: 1.0,
    category: "Tall",
    description: "T-bar with two diagonal slashes indicating 2 yarn-overs.",
  },
  dtr: {
    type: "dtr",
    nameUS: "Double Treble Crochet",
    nameUK: "Triple Treble Crochet",
    abbrUS: "dtr",
    abbrUK: "ttr",
    heightUnits: 3.0,
    widthUnits: 1.0,
    category: "Tall",
    description: "Extra-tall T-bar with three diagonal slashes for airy lace.",
  },
  inc: {
    type: "inc",
    nameUS: "Increase (2 sc in 1)",
    nameUK: "Increase (2 dc in 1)",
    abbrUS: "inc",
    abbrUK: "inc",
    heightUnits: 1.15,
    widthUnits: 1.25,
    category: "Shaping",
    description: "Inverted V with two stitches anchored in one base stitch.",
  },
  dec: {
    type: "dec",
    nameUS: "Decrease (sc2tog)",
    nameUK: "Decrease (dc2tog)",
    abbrUS: "dec",
    abbrUK: "dec",
    heightUnits: 1.15,
    widthUnits: 1.25,
    category: "Shaping",
    description: "Two legs converging into one crown to reduce stitch count.",
  },
  dc_inc: {
    type: "dc_inc",
    nameUS: "Double Crochet Increase",
    nameUK: "Treble Increase",
    abbrUS: "2 dc inc",
    abbrUK: "2 tr inc",
    heightUnits: 2.0,
    widthUnits: 1.4,
    category: "Shaping",
    description: "Two tall posts fanning from a single stitch base.",
  },
  dc2tog: {
    type: "dc2tog",
    nameUS: "Double Crochet 2 Together",
    nameUK: "Treble 2 Together",
    abbrUS: "dc2tog",
    abbrUK: "tr2tog",
    heightUnits: 2.0,
    widthUnits: 1.35,
    category: "Shaping",
    description: "Two double crochet posts joined at the top.",
  },
  shell: {
    type: "shell",
    nameUS: "3-dc Shell / Granny Fan",
    nameUK: "3-tr Shell / Granny Fan",
    abbrUS: "3-dc shell",
    abbrUK: "3-tr shell",
    heightUnits: 2.05,
    widthUnits: 1.9,
    category: "Texture",
    description: "Three double crochet posts radiating from a shared space.",
  },
  tr_shell: {
    type: "tr_shell",
    nameUS: "3-tr Corner Fan",
    nameUK: "3-dtr Corner Fan",
    abbrUS: "3-tr fan",
    abbrUK: "3-dtr fan",
    heightUnits: 2.55,
    widthUnits: 2.0,
    category: "Texture",
    description: "Three tall treble crochet posts forming crisp motif corners.",
  },
  bobble: {
    type: "bobble",
    nameUS: "Bobble / Puff Stitch",
    nameUK: "Bobble / Puff Stitch",
    abbrUS: "puff/bo",
    abbrUK: "puff/bo",
    heightUnits: 2.0,
    widthUnits: 1.45,
    category: "Texture",
    description: "Plump 3D cluster of curved yarn-over loops closed at top and bottom.",
  },
  cluster: {
    type: "cluster",
    nameUS: "3-dc Cluster",
    nameUK: "3-tr Cluster",
    abbrUS: "cl",
    abbrUK: "cl",
    heightUnits: 2.0,
    widthUnits: 1.45,
    category: "Texture",
    description: "Three partial double crochets drawn together into one crown.",
  },
  fpdc: {
    type: "fpdc",
    nameUS: "Front Post Double Crochet",
    nameUK: "Front Post Treble",
    abbrUS: "fpdc",
    abbrUK: "fptr",
    heightUnits: 2.05,
    widthUnits: 1.05,
    category: "Post & Loop",
    description: "Worked around the front of the post below for raised 3D ridges.",
  },
  bpdc: {
    type: "bpdc",
    nameUS: "Back Post Double Crochet",
    nameUK: "Back Post Treble",
    abbrUS: "bpdc",
    abbrUK: "bptr",
    heightUnits: 2.05,
    widthUnits: 1.05,
    category: "Post & Loop",
    description: "Worked around the back of the post below for recessed ribbing.",
  },
  blo_sc: {
    type: "blo_sc",
    nameUS: "Single Crochet BLO",
    nameUK: "Double Crochet BLO",
    abbrUS: "sc BLO",
    abbrUK: "dc BLO",
    heightUnits: 1.15,
    widthUnits: 1.0,
    category: "Post & Loop",
    description: "Worked into the back loop only (curved arc underneath) for ribbed texture.",
  },
  blo_hdc: {
    type: "blo_hdc",
    nameUS: "Half Double Crochet BLO",
    nameUK: "Half Treble BLO",
    abbrUS: "hdc BLO",
    abbrUK: "htr BLO",
    heightUnits: 1.5,
    widthUnits: 1.0,
    category: "Post & Loop",
    description: "Stretchy knit-look ribbing worked in the back loop only.",
  },
};

export const SYMBOL_LIST_ORDERED: CrochetSymbolMeta[] = [
  CROCHET_SYMBOLS.ch,
  CROCHET_SYMBOLS.slst,
  CROCHET_SYMBOLS.sc,
  CROCHET_SYMBOLS.hdc,
  CROCHET_SYMBOLS.dc,
  CROCHET_SYMBOLS.tr,
  CROCHET_SYMBOLS.dtr,
  CROCHET_SYMBOLS.magic_ring,
  CROCHET_SYMBOLS.inc,
  CROCHET_SYMBOLS.dec,
  CROCHET_SYMBOLS.dc_inc,
  CROCHET_SYMBOLS.dc2tog,
  CROCHET_SYMBOLS.shell,
  CROCHET_SYMBOLS.tr_shell,
  CROCHET_SYMBOLS.bobble,
  CROCHET_SYMBOLS.cluster,
  CROCHET_SYMBOLS.fpdc,
  CROCHET_SYMBOLS.bpdc,
  CROCHET_SYMBOLS.blo_sc,
  CROCHET_SYMBOLS.blo_hdc,
  CROCHET_SYMBOLS.ch_arch,
];

export interface ChartStitch {
  type: CrochetSymbolType;
  label?: string; // e.g., "ch-2", "ch-5"
  isCorner?: boolean;
  isTurningChain?: boolean;
}

export interface ChartRow {
  rowIndex: number; // 0-based rendered index
  stepIndex: number; // Index in section.steps
  stepId: string; // e.g. "0-2" for tracker sync
  stepLabel: string; // e.g. "Rnd 1", "Row 2"
  instruction: string;
  stitchCountLabel?: string;
  turningChains: number;
  stitches: ChartStitch[];
  joinWithSlSt: boolean;
  isFoundation?: boolean;
  isNoteOnly?: boolean;
  repeatRangeBadge?: string; // e.g. "× 5 rnds"
  isSwatchCapped?: boolean;
  actualStitchCount?: number;
  direction: "rtl" | "ltr" | "ccw"; // Odd flat rows RTL, Even flat rows LTR, Rounds CCW
}

export interface ParsedCrochetChart {
  title: string;
  layout: "round" | "flat";
  hasMagicRing: boolean;
  hasSquareCorners: boolean;
  rows: ChartRow[];
  usedSymbols: CrochetSymbolType[];
  isSwatchPreview: boolean;
  swatchNote?: string;
}

export function mapStitchGuideToSymbol(stitch: StitchGuideItem): CrochetSymbolType {
  if (stitch.id === "increase") return "inc";
  if (stitch.id === "invisible-decrease") return "dec";
  switch (stitch.svgDiagramType) {
    case "chain":
      return "ch";
    case "magic-ring":
      return "magic_ring";
    case "slip-stitch":
      return "slst";
    case "single":
      return "sc";
    case "half-double":
      return "hdc";
    case "double":
      return "dc";
    case "treble":
      return "tr";
    case "bobble":
      return "bobble";
    case "cluster":
      return "cluster";
    default:
      return "sc";
  }
}

export function getSymbolDisplayName(type: CrochetSymbolType, terminology: TerminologyType): string {
  const meta = CROCHET_SYMBOLS[type];
  return terminology === "UK" ? meta.nameUK : meta.nameUS;
}

export function getSymbolDisplayAbbr(type: CrochetSymbolType, terminology: TerminologyType): string {
  const meta = CROCHET_SYMBOLS[type];
  return terminology === "UK" ? meta.abbrUK : meta.abbrUS;
}

/**
 * Normalize a single stitch token in either US or UK terminology to canonical CYC symbol type.
 */
function normalizeTokenToSymbol(
  rawToken: string,
  terminology: TerminologyType,
  isBlo: boolean
): CrochetSymbolType | null {
  const t = rawToken.toLowerCase().trim();

  if (/\b(puff|bobble|bo|popcorn)\b/.test(t)) return "bobble";
  if (/\b(cluster|cl)\b/.test(t)) return "cluster";
  if (/\b(shell|fan)\b/.test(t)) return "shell";
  if (/\b(fpdc|fptr|front\s+post)\b/.test(t)) return "fpdc";
  if (/\b(bpdc|bptr|back\s+post)\b/.test(t)) return "bpdc";
  if (/\b(inv-?dec|sc2tog|dec|decrease)\b/.test(t)) return "dec";
  if (/\b(dc2tog|tr2tog)\b/.test(t)) return terminology === "UK" && t.includes("dc2tog") ? "dec" : "dc2tog";
  if (/\b(inc|increase)\b/.test(t)) return "inc";
  if (/\b(sl\s*st|slip\s*stitch|ss)\b/.test(t)) return "slst";
  if (/\b(ch|chain)\b/.test(t)) return "ch";

  if (terminology === "UK") {
    if (/\b(ttr|triple\s*treble)\b/.test(t)) return "dtr";
    if (/\b(dtr|double\s*treble)\b/.test(t)) return "tr";
    if (/\b(htr|half\s*treble)\b/.test(t)) return isBlo ? "blo_hdc" : "hdc";
    if (/\b(tr|treble)\b/.test(t)) return "dc";
    if (/\b(dc|double\s*crochet)\b/.test(t)) return isBlo ? "blo_sc" : "sc";
    if (/\b(sc|single\s*crochet)\b/.test(t)) return isBlo ? "blo_sc" : "sc";
  } else {
    if (/\b(dtr|double\s*treble)\b/.test(t)) return "dtr";
    if (/\b(tr|treble|triple)\b/.test(t)) return "tr";
    if (/\b(hdc|half\s*double)\b/.test(t)) return isBlo ? "blo_hdc" : "hdc";
    if (/\b(dc|double\s*crochet)\b/.test(t)) return "dc";
    if (/\b(sc|single\s*crochet)\b/.test(t)) return isBlo ? "blo_sc" : "sc";
  }

  return null;
}

/**
 * Extract numeric target stitch count from a stitchCount string or instruction tail, e.g. "(24 sts)" or "16 dc"
 */
function extractTargetCount(stitchCount?: string, instruction?: string): number | null {
  const sources = [stitchCount || "", instruction || ""];
  for (const src of sources) {
    // Match explicit total like "48 sts", "16 dc", "36 hdc", "140 dc", "50 sc"
    const m = src.match(/(\d+)\s*(?:sts?|stitches?|dc|sc|hdc|tr|htr|ch|puff|petals?|loops?)/i);
    if (m) {
      const val = parseInt(m[1], 10);
      if (val > 0 && val <= 600) return val;
    }
    const paren = src.match(/\((\d+)\)\s*$/);
    if (paren) {
      const val = parseInt(paren[1], 10);
      if (val > 0 && val <= 600) return val;
    }
  }
  return null;
}

/**
 * Parse a clause containing comma-separated stitch expressions like "3 dc, ch 2, 3 dc" or "2 sc, inc"
 */
function parseStitchPhrase(
  phrase: string,
  terminology: TerminologyType,
  isBlo: boolean,
  isCornerContext = false
): ChartStitch[] {
  const result: ChartStitch[] = [];
  const parts = phrase.split(/,|;|\band\b/i).map((p) => p.trim()).filter(Boolean);

  for (const part of parts) {
    const lower = part.toLowerCase();

    // Skip non-stitch verbs/phrases
    if (
      /^(turn|fasten\s+off|join|weave|stuff|leave|skip|repeat|flatten|pin|insert\s+safety|work\s+in|with\s+\w+\s+yarn)/i.test(
        lower
      )
    ) {
      continue;
    }

    // Check for granny shell / fan groups: "3 tr", "3 dc", "3 hdc" in a space or corner
    const fanMatch = lower.match(
      /^(\d+)\s*(tr|dc|hdc|sc|dtr|htr)(?:\s+in\s+(?:next|same|corner|every|each)|$|\s+around|\s+into)/i
    );
    if (fanMatch) {
      const count = parseInt(fanMatch[1], 10);
      const sym = normalizeTokenToSymbol(fanMatch[2], terminology, isBlo) || "sc";

      // Collapse 3 dc or 3 tr inside a granny space/corner into an authentic shell symbol
      if (count === 3 && (sym === "dc" || sym === "tr") && (isCornerContext || /space|corner|same|every/.test(lower))) {
        result.push({
          type: sym === "tr" ? "tr_shell" : "shell",
          isCorner: isCornerContext,
        });
        continue;
      }
      if (count === 2 && sym === "dc" && /same|inc|corner|space/.test(lower)) {
        result.push({ type: "dc_inc", isCorner: isCornerContext });
        continue;
      }
      if (count === 2 && sym === "sc" && /same|inc/.test(lower)) {
        result.push({ type: "inc", isCorner: isCornerContext });
        continue;
      }

      const capped = Math.min(count, 24);
      for (let i = 0; i < capped; i++) {
        result.push({ type: sym, isCorner: isCornerContext });
      }
      continue;
    }

    // Check for chain space: "ch 2", "ch 5", "ch-2"
    const chMatch = lower.match(/\bch(?:ain)?[-\s]*(\d+)\b/i);
    if (chMatch && !/counts\s+as/.test(lower)) {
      const n = parseInt(chMatch[1], 10);
      if (n >= 4) {
        result.push({ type: "ch_arch", label: `ch-${n}`, isCorner: isCornerContext });
      } else {
        for (let i = 0; i < n; i++) {
          result.push({ type: "ch", isCorner: isCornerContext });
        }
      }
      continue;
    }

    // Check for "in next N sts" or "around next N sts": e.g., "fpdc around next 2 sts", "dc in next 2 sts"
    const nextNMatch = lower.match(
      /\b(fpdc|bpdc|fptr|bptr|dc|sc|hdc|tr|htr|dtr|puff\s*stitch|puff|bobble|cluster|inc|inv-?dec|dec|sc2tog)\b.*?\bnext\s+(\d+)\s*(?:sts?|stitches?|spaces?|side\s+spaces?)/i
    );
    if (nextNMatch) {
      const sym = normalizeTokenToSymbol(nextNMatch[1], terminology, isBlo) || "sc";
      const n = Math.min(parseInt(nextNMatch[2], 10), 12);
      // Check if it says "3 dc in each of next 3 side spaces"
      const groupPrefix = lower.match(/^(\d+)\s*(dc|tr|hdc|sc)/);
      if (groupPrefix && parseInt(groupPrefix[1], 10) === 3 && (sym === "dc" || sym === "tr")) {
        for (let i = 0; i < n; i++) {
          result.push({ type: sym === "tr" ? "tr_shell" : "shell" });
        }
      } else {
        for (let i = 0; i < n; i++) {
          result.push({ type: sym });
        }
      }
      continue;
    }

    // Check for "<count> <stitch>" anywhere in part: e.g. "2 sc", "1 sc", "3 hdc in next space"
    const countBefore = lower.match(
      /\b(\d+)\s*(fpdc|bpdc|fptr|bptr|inv-?dec|sc2tog|dc2tog|tr2tog|sl\s*st|puff\s*stitch|puff|bobble|cluster|shell|hdc|htr|dtr|dc|sc|tr|inc|dec|ch)\b/i
    );
    if (countBefore) {
      const count = parseInt(countBefore[1], 10);
      const sym = normalizeTokenToSymbol(countBefore[2], terminology, isBlo);
      if (sym) {
        if (count === 3 && (sym === "dc" || sym === "tr") && /space|corner|same|every/.test(lower)) {
          result.push({ type: sym === "tr" ? "tr_shell" : "shell", isCorner: isCornerContext });
        } else {
          const capped = Math.min(count, 24);
          for (let i = 0; i < capped; i++) {
            result.push({ type: sym, isCorner: isCornerContext });
          }
        }
        continue;
      }
    }

    // Check for "<stitch> x <count>": e.g. "inv-dec x 6"
    const afterX = lower.match(
      /\b(fpdc|bpdc|inv-?dec|sc2tog|dc2tog|sl\s*st|puff\s*stitch|puff|bobble|cluster|shell|hdc|htr|dtr|dc|sc|tr|inc|dec)\s*(?:x|×|\*)\s*(\d+)/i
    );
    if (afterX) {
      const sym = normalizeTokenToSymbol(afterX[1], terminology, isBlo);
      const count = Math.min(parseInt(afterX[2], 10), 24);
      if (sym) {
        for (let i = 0; i < count; i++) {
          result.push({ type: sym });
        }
        continue;
      }
    }

    // Single stitch keyword mention
    const singleSym = normalizeTokenToSymbol(lower, terminology, isBlo);
    if (singleSym) {
      result.push({ type: singleSym, isCorner: isCornerContext });
    }
  }

  return result;
}

/**
 * Determine if a step is purely an assembly/eye placement/sewing instruction without crochet stitches.
 */
function isNonStitchNote(step: PatternStep): boolean {
  const txt = `${step.stepNumber} ${step.instruction}`.toLowerCase();
  if (/eye\s*placement|insert\s+safety\s+eyes|fold\s+brim|cinch\s+crown|layout\s*&\s*seam|attach\s+pompom/.test(txt)) {
    return true;
  }
  const hasAnyStitch = /\b(ch|chain|sc|dc|hdc|tr|htr|dtr|inc|dec|inv-?dec|sc2tog|dc2tog|sl\s*st|puff|bobble|cluster|shell|fpdc|bpdc|repeat\s+row|repeat\s+rnd)\b/i.test(
    step.instruction
  );
  return !hasAnyStitch;
}

/**
 * Detect range badge like "Rnd 6-10 (5 rnds)" or "Rows 3 - 34"
 */
function extractRangeBadge(stepNumber: string): { isRange: boolean; badge?: string; repeatCount?: number } {
  const m = stepNumber.match(/(?:rnds?|rounds?|rows?)\s*(\d+)\s*[-–to]+\s*(\d+)/i);
  if (m) {
    const start = parseInt(m[1], 10);
    const end = parseInt(m[2], 10);
    if (end > start) {
      const diff = end - start + 1;
      const unit = /row/i.test(stepNumber) ? "rows" : "rnds";
      return { isRange: true, badge: `× ${diff} ${unit}`, repeatCount: diff };
    }
  }
  return { isRange: false };
}

/**
 * Parse a single PatternStep into a ChartRow.
 */
function parseStepToRow(
  step: PatternStep,
  stepIndex: number,
  secIdx: number,
  terminology: TerminologyType,
  layout: "round" | "flat",
  previousRows: ChartRow[]
): ChartRow {
  const rawInstr = step.instruction.trim();
  const lower = rawInstr.toLowerCase();
  const stepLabel = step.stepNumber.trim() || (layout === "round" ? `Rnd ${stepIndex + 1}` : `Row ${stepIndex + 1}`);
  const stepId = `${secIdx}-${stepIndex}`;
  const rangeInfo = extractRangeBadge(stepLabel);
  const isBlo = /\b(blo|back\s+loop\s+only)\b/i.test(rawInstr);
  const joinWithSlSt = /\b(sl\s*st\s+to\s+(?:join|first|1st|top)|join\s+with\s+sl\s*st)\b/i.test(rawInstr);

  // Direction for flat rows: Foundation/Odd = RTL, Even = LTR; Rounds = CCW
  const activeNonNoteCount = previousRows.filter((r) => !r.isNoteOnly && !r.isFoundation).length;
  const direction: "rtl" | "ltr" | "ccw" =
    layout === "round" ? "ccw" : activeNonNoteCount % 2 === 0 ? "rtl" : "ltr";

  // 1. Check non-stitch placement/finishing step
  if (isNonStitchNote(step)) {
    return {
      rowIndex: previousRows.length,
      stepIndex,
      stepId,
      stepLabel,
      instruction: rawInstr,
      stitchCountLabel: step.stitchCount,
      turningChains: 0,
      stitches: [],
      joinWithSlSt: false,
      isNoteOnly: true,
      direction,
    };
  }

  // 2. Check Foundation Chain row: e.g. "ch 38 loosely" or "ch 142"
  const isFoundationLabel = /foundation|start|base\s+ch/i.test(stepLabel);
  const foundationChMatch = lower.match(/^ch(?:ain)?\s+(\d+)\b/);
  if (isFoundationLabel || (foundationChMatch && !/\b(sc|dc|hdc|tr|htr|inc|dec|turn)\b/.test(lower))) {
    const chCount = foundationChMatch ? parseInt(foundationChMatch[1], 10) : extractTargetCount(step.stitchCount, rawInstr) || 16;
    const maxFlatRender = 18;
    const capped = chCount > maxFlatRender;
    const renderCount = capped ? maxFlatRender : Math.max(4, chCount);
    const stitches: ChartStitch[] = Array.from({ length: renderCount }, () => ({ type: "ch" }));
    return {
      rowIndex: previousRows.length,
      stepIndex,
      stepId,
      stepLabel,
      instruction: rawInstr,
      stitchCountLabel: step.stitchCount || `${chCount} ch`,
      turningChains: 0,
      stitches,
      joinWithSlSt: false,
      isFoundation: true,
      isSwatchCapped: capped,
      actualStitchCount: chCount,
      direction: "rtl",
    };
  }

  // 3. Check "Repeat Row X" or "Repeat Rows 2 and 3"
  const repeatRowsMatch = lower.match(/repeat\s+rows?\s+(\d+)(?:\s*(?:and|&|-)\s*(\d+))?/i);
  if (repeatRowsMatch && previousRows.length > 0) {
    const refNum = parseInt(repeatRowsMatch[1], 10);
    const refRow =
      previousRows.find((r) => new RegExp(`row\\s*${refNum}\\b`, "i").test(r.stepLabel)) ||
      previousRows[previousRows.length - 1];
    return {
      rowIndex: previousRows.length,
      stepIndex,
      stepId,
      stepLabel,
      instruction: rawInstr,
      stitchCountLabel: step.stitchCount || refRow.stitchCountLabel,
      turningChains: refRow.turningChains,
      stitches: refRow.stitches.map((s) => ({ ...s })),
      joinWithSlSt: refRow.joinWithSlSt,
      repeatRangeBadge: rangeInfo.badge || "Repeat swatch",
      isSwatchCapped: refRow.isSwatchCapped,
      actualStitchCount: refRow.actualStitchCount,
      direction,
    };
  }

  // Detect turning chain at start of instruction: e.g. "ch 3 (counts as 1st dc)", "ch 2 (does not count)"
  let turningChains = 0;
  let workingText = rawInstr;
  const startChMatch = workingText.match(/^(?:with\s+[^,.]+[,.]\s*)?ch(?:ain)?\s+(\d+)\b(?:\s*\([^)]*\))?[,.\s]*/i);
  if (startChMatch) {
    turningChains = Math.min(parseInt(startChMatch[1], 10), 4);
    workingText = workingText.slice(startChMatch[0].length).trim();
  }

  const targetCount = extractTargetCount(step.stitchCount, rawInstr);
  const prevStitchCount = previousRows.length > 0 ? previousRows[previousRows.length - 1].stitches.length : 12;
  let stitches: ChartStitch[] = [];

  // 4. Special case: Granny-style starred corner repeat `*(3 tr, ch 2, 3 tr) in corner..., ...*. Repeat * to * 3 more times`
  const starRepeatMatch = workingText.match(/\*([^*]+)\*/);
  if (starRepeatMatch) {
    const inner = starRepeatMatch[1].trim();
    const afterStar = workingText.slice(workingText.indexOf(starRepeatMatch[0]) + starRepeatMatch[0].length).trim();

    // Parse inner segment, handling corner `(3 dc, ch 2, 3 dc)` groups explicitly
    const unitStitches: ChartStitch[] = [];
    const cornerRegex = /\(([^)]+)\)\s*(?:in\s+(?:the\s+)?(?:same|corner|next)[^,.*]*)?/gi;
    let lastIdx = 0;
    let m: RegExpExecArray | null;
    while ((m = cornerRegex.exec(inner)) !== null) {
      if (m.index > lastIdx) {
        const before = inner.slice(lastIdx, m.index).trim();
        if (before) unitStitches.push(...parseStitchPhrase(before, terminology, isBlo, false));
      }
      const isCorner = /corner|ch\s*2|ch\s*3/i.test(m[0]);
      unitStitches.push(...parseStitchPhrase(m[1], terminology, isBlo, isCorner));
      lastIdx = m.index + m[0].length;
    }
    if (lastIdx < inner.length) {
      const tail = inner.slice(lastIdx).trim();
      if (tail) unitStitches.push(...parseStitchPhrase(tail, terminology, isBlo, false));
    }

    // Determine how many times to repeat unitStitches
    let repeats = 4;
    const moreTimesMatch = afterStar.match(/(\d+)\s+more\s+times?/i);
    const totalTimesMatch = afterStar.match(/(?:repeat|x|×)\s*(\d+)\s*times?/i);
    if (moreTimesMatch) {
      repeats = parseInt(moreTimesMatch[1], 10) + 1;
    } else if (totalTimesMatch) {
      repeats = parseInt(totalTimesMatch[1], 10);
    } else if (/around/i.test(afterStar) && layout === "round") {
      if (unitStitches.some((s) => s.isCorner)) {
        repeats = 4;
      } else if (targetCount && unitStitches.length > 0) {
        repeats = Math.max(2, Math.min(12, Math.round(targetCount / unitStitches.length)));
      } else {
        repeats = Math.max(4, Math.min(10, prevStitchCount));
      }
    } else if (layout === "flat") {
      // Fit swatch width (~15-18 stitches)
      const desiredWidth = Math.min(18, prevStitchCount || 15);
      repeats = Math.max(2, Math.min(6, Math.floor((desiredWidth - 2) / Math.max(1, unitStitches.length))));
    }

    for (let r = 0; r < repeats; r++) {
      stitches.push(...unitStitches.map((s) => ({ ...s })));
    }

    // Parse any explicit ending after "until last N sts:" (like Waffle Stitch Rows 2 & 3)
    const endTailMatch = afterStar.match(/until\s+last\s+\d+\s*sts?[:\s]+([^.]+)/i);
    if (endTailMatch) {
      stitches.push(...parseStitchPhrase(endTailMatch[1], terminology, isBlo, false));
    }
  }

  // 5. Parenthesized repeat: e.g. "(2 sc, inc) x 6", "(1 sc, inv-dec) x 6", "(sc, ch 5) in each st around", "(Puff stitch, ch 1) into every st around"
  if (stitches.length === 0) {
    const parenRepeat = workingText.match(/\(([^)]+)\)\s*(?:(?:x|×|\*)\s*(\d+)|(\d+)\s*times?|(?:in|into)\s+(?:each|every)\s+(?:st|stitch|loop)\s+around)/i);
    if (parenRepeat) {
      const innerStitches = parseStitchPhrase(parenRepeat[1], terminology, isBlo, false);
      let times = 6;
      if (parenRepeat[2]) {
        times = parseInt(parenRepeat[2], 10);
      } else if (parenRepeat[3]) {
        times = parseInt(parenRepeat[3], 10);
      } else {
        // "in each st around" -> match previous round stitch count or target
        const prevCount = previousRows.length > 0 ? previousRows[previousRows.length - 1].stitches.length : 8;
        times = targetCount && targetCount <= 24 ? Math.min(16, targetCount) : Math.min(16, Math.max(6, prevCount));
      }

      if (innerStitches.length > 0) {
        for (let i = 0; i < times; i++) {
          stitches.push(...innerStitches.map((s) => ({ ...s })));
        }
      }
    }
  }

  // 6. Special case: "3 dc into EVERY single crochet around" (e.g. Scrunchie ruffle round)
  if (stitches.length === 0 && /3\s*dc\s+into\s+every/i.test(lower)) {
    const count = 16;
    stitches = Array.from({ length: count }, () => ({ type: "shell" as CrochetSymbolType }));
  }

  // 7. Special case: "inc in every st around" or "2 sc in each st around"
  if (stitches.length === 0 && /\b(inc|2\s*sc)\s+(?:in|into)\s+(?:every|each)\s+(?:st|stitch)/i.test(lower)) {
    const incCount = targetCount ? Math.max(4, Math.round(targetCount / 2)) : Math.max(6, prevStitchCount);
    stitches = Array.from({ length: Math.min(incCount, 18) }, () => ({ type: "inc" as CrochetSymbolType }));
  }

  // 8. Special case: "X in each st around" or "X in each ch/st across"
  if (stitches.length === 0 && /\b(in\s+each|across|around|evenly\s+around)\b/i.test(lower)) {
    // Find primary stitch mentioned
    const primaryMatch = workingText.match(
      /\b(fpdc|bpdc|fptr|bptr|inv-?dec|sc2tog|dc2tog|sl\s*st|puff\s*stitch|puff|bobble|cluster|hdc|htr|dtr|dc|sc|tr|inc|dec)\b/i
    );
    const sym = primaryMatch ? normalizeTokenToSymbol(primaryMatch[1], terminology, isBlo) || "sc" : "sc";
    let count = targetCount || prevStitchCount || (layout === "round" ? 12 : 14);
    if (layout === "flat") {
      // Match previous flat row width if available
      const prevFlat = previousRows.find((r) => !r.isNoteOnly && r.stitches.length > 0);
      if (prevFlat) count = Math.min(count, prevFlat.stitches.length);
    }
    const maxRender = layout === "round" ? 36 : 18;
    const renderCount = Math.min(Math.max(4, count), maxRender);
    stitches = Array.from({ length: renderCount }, () => ({ type: sym }));
  }

  // 9. General phrase fallback (handles "6 sc into MR", "16 dc into Magic Ring", "inv-dec x 6", custom written rows like "sc, hdc, dc, tr, dc, hdc, sc")
  if (stitches.length === 0) {
    stitches = parseStitchPhrase(workingText, terminology, isBlo, false);
  }

  // 10. Safety fallback if still empty
  if (stitches.length === 0) {
    const fallbackCount = Math.min(targetCount || 8, 16);
    stitches = Array.from({ length: fallbackCount }, () => ({ type: "sc" as CrochetSymbolType }));
  }

  // Cap overly massive stitch counts so SVG stays legible and crisp
  const maxAllowed = layout === "round" ? 44 : 18;
  let isSwatchCapped = false;
  let actualStitchCount = targetCount || stitches.length;

  if (stitches.length > maxAllowed) {
    isSwatchCapped = true;
    actualStitchCount = Math.max(actualStitchCount, stitches.length);
    stitches = stitches.slice(0, maxAllowed);
  } else if (targetCount && targetCount > maxAllowed && stitches.length <= maxAllowed) {
    isSwatchCapped = true;
    actualStitchCount = targetCount;
  }

  // For flat rows where turning chain counts as 1st stitch (e.g., Waffle stitch), prepend a visual dc/ch edge marker
  if (layout === "flat" && turningChains > 0 && /counts\s+as\s+1st/i.test(lower) && stitches.length < maxAllowed) {
    // Keep turningChains numeric so renderer draws vertical chain stack neatly on row edge
  }

  return {
    rowIndex: previousRows.length,
    stepIndex,
    stepId,
    stepLabel,
    instruction: rawInstr,
    stitchCountLabel: step.stitchCount,
    turningChains,
    stitches,
    joinWithSlSt,
    repeatRangeBadge: rangeInfo.badge,
    isSwatchCapped,
    actualStitchCount,
    direction,
  };
}

/**
 * Auto-detect whether a section is worked in the round or in flat rows.
 */
export function detectSectionLayout(section: PatternSection): "round" | "flat" {
  const combined = `${section.sectionName} ${section.steps.map((s) => `${s.stepNumber} ${s.instruction}`).join(" ")}`.toLowerCase();

  let roundScore = 0;
  let flatScore = 0;

  if (/\b(rnd|round|magic\s*ring|\bmr\b|granny|motif|spiral|coaster|elastic|hair\s*band|in\s+the\s+round)\b/.test(combined)) {
    roundScore += 4;
  }
  if (/\b(around|join\s+with\s+sl\s*st|sl\s*st\s+to\s+(?:join|first|1st|top))\b/.test(combined)) {
    roundScore += 2;
  }
  if (/\b(row\s*\d|rows?\s*\d|foundation|turn\.|ch\s+\d+\s+loosely|across\.\s*turn)\b/.test(combined)) {
    flatScore += 4;
  }
  if (/\b(blanket|scarf|waffle|ribbed\s+body|flat\s+rectangle|panel)\b/.test(combined)) {
    flatScore += 2;
  }

  return roundScore >= flatScore ? "round" : "flat";
}

/**
 * Convert a PatternSection into a structured ParsedCrochetChart ready for SVG rendering.
 */
export function parseSectionToChart(
  section: PatternSection,
  terminology: TerminologyType,
  secIdx = 0,
  overrideLayout?: "auto" | "round" | "flat"
): ParsedCrochetChart {
  const detectedLayout = detectSectionLayout(section);
  const layout: "round" | "flat" =
    overrideLayout && overrideLayout !== "auto" ? overrideLayout : detectedLayout;

  const combinedText = section.steps.map((s) => s.instruction).join(" ").toLowerCase();
  const hasMagicRing = layout === "round" && /\b(magic\s*ring|mr|elastic|hair\s*band)\b/.test(combinedText);

  const rows: ChartRow[] = [];
  for (let i = 0; i < section.steps.length; i++) {
    const parsedRow = parseStepToRow(section.steps[i], i, secIdx, terminology, layout, rows);
    rows.push(parsedRow);
  }

  const usedSet = new Set<CrochetSymbolType>();
  if (hasMagicRing) usedSet.add("magic_ring");

  let hasSquareCorners = false;
  let isSwatchPreview = false;
  let maxActualCount = 0;

  for (const row of rows) {
    if (row.turningChains > 0) usedSet.add("ch");
    if (row.joinWithSlSt) usedSet.add("slst");
    if (row.isSwatchCapped) {
      isSwatchPreview = true;
      if (row.actualStitchCount && row.actualStitchCount > maxActualCount) {
        maxActualCount = row.actualStitchCount;
      }
    }
    if (row.repeatRangeBadge) {
      isSwatchPreview = true;
    }
    for (const st of row.stitches) {
      usedSet.add(st.type);
      if (st.isCorner) hasSquareCorners = true;
    }
  }

  const usedSymbols = SYMBOL_LIST_ORDERED.map((m) => m.type).filter((t) => usedSet.has(t));

  return {
    title: section.sectionName,
    layout,
    hasMagicRing,
    hasSquareCorners,
    rows,
    usedSymbols,
    isSwatchPreview,
    swatchNote: isSwatchPreview
      ? maxActualCount > 24
        ? `Showing scaled stitch repeat swatch (full pattern reaches ${maxActualCount} sts)`
        : "Multi-row repeats are condensed into representative chart rows"
      : undefined,
  };
}

/**
 * Parse custom free-form written crochet instructions (one row/round per line) into a ParsedCrochetChart.
 */
export function parseCustomTextToChart(
  rawText: string,
  title: string,
  terminology: TerminologyType,
  layoutMode: "auto" | "round" | "flat" = "auto"
): ParsedCrochetChart {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const steps: PatternStep[] = lines.map((line, idx) => {
    const colonIdx = line.indexOf(":");
    let stepNumber = `Step ${idx + 1}`;
    let instruction = line;
    if (colonIdx > 0 && colonIdx < 28) {
      stepNumber = line.slice(0, colonIdx).trim();
      instruction = line.slice(colonIdx + 1).trim();
    } else if (/^(rnd|round|row|foundation)\b/i.test(line)) {
      const m = line.match(/^((?:rnd|round|row)\s*\d+(?:\s*[-–]\s*\d+)?|foundation)\b[\s.-]*(.*)$/i);
      if (m) {
        stepNumber = m[1].trim();
        instruction = m[2].trim();
      }
    }

    // Extract trailing stitch count in parentheses like "(24 sts)"
    let stitchCount: string | undefined;
    const countMatch = instruction.match(/\(([^)]*(?:sts?|dc|sc|hdc|tr|ch|loops?)[^)]*)\)\s*$/i);
    if (countMatch) {
      stitchCount = countMatch[1].trim();
    }

    return { stepNumber, instruction, stitchCount };
  });

  const section: PatternSection = {
    sectionName: title || "Custom Stitch Chart",
    steps,
  };

  return parseSectionToChart(section, terminology, 0, layoutMode);
}

export interface ChartPreset {
  id: string;
  name: string;
  layout: "round" | "flat";
  difficulty: "Beginner" | "Easy" | "Intermediate";
  description: string;
  patternText: string;
}

export const CHART_PRESETS: ChartPreset[] = [
  {
    id: "classic-granny",
    name: "Classic Granny Square",
    layout: "round",
    difficulty: "Beginner",
    description: "Iconic 4-corner floral square built with 3-dc granny shells and ch-2 corners.",
    patternText: `Rnd 1: 12 dc into Magic Ring. Sl st to join. (12 dc)
Rnd 2: *(3 dc, ch 2, 3 dc) in corner space, ch 1*. Repeat * to * 3 more times. Sl st to join. (24 dc)
Rnd 3: *(3 dc, ch 2, 3 dc) in corner space, 3 dc in next side space*. Repeat * to * 3 more times. Sl st to join. (36 dc)
Rnd 4: *(3 dc, ch 2, 3 dc) in corner space, 3 dc in each of next 2 side spaces*. Repeat * to * 3 more times. Sl st to join. (48 dc)`,
  },
  {
    id: "flat-amigurumi-circle",
    name: "Flat Amigurumi Circle",
    layout: "round",
    difficulty: "Beginner",
    description: "Standard 6-increase mathematical spiral used for amigurumi heads, balls, and coasters.",
    patternText: `Rnd 1: 6 sc into MR (6 sts)
Rnd 2: inc in every st around (12 sts)
Rnd 3: (1 sc, inc) x 6 (18 sts)
Rnd 4: (2 sc, inc) x 6 (24 sts)
Rnd 5: (3 sc, inc) x 6 (30 sts)`,
  },
  {
    id: "waffle-swatch",
    name: "3D Waffle Stitch Swatch",
    layout: "flat",
    difficulty: "Intermediate",
    description: "Deep thermal grid combining standard double crochet with raised Front Post Double Crochet.",
    patternText: `Foundation: ch 16 (16 ch)
Row 1: dc in 4th ch from hook and in each ch across. Turn. (14 dc)
Row 2: ch 3, *fpdc around next st, dc in next 2 sts*. Repeat * to * until last 2 sts: fpdc around next st, dc in last st. Turn. (14 sts)
Row 3: ch 3, *dc in next st, fpdc around next 2 sts*. Repeat * to * until last 2 sts: dc in next st, dc in last st. Turn. (14 sts)
Row 4: ch 3, *fpdc around next st, dc in next 2 sts*. Repeat * to * until last 2 sts: fpdc around next st, dc in last st. Turn. (14 sts)`,
  },
  {
    id: "scalloped-shell-lace",
    name: "Scalloped Shell Lace",
    layout: "flat",
    difficulty: "Easy",
    description: "Flowing wavy lace alternating single crochet anchors with 3-dc fan shells.",
    patternText: `Foundation: ch 15 (15 ch)
Row 1: sc in 2nd ch from hook and in each ch across. Turn. (14 sc)
Row 2: ch 3, *shell, sc, shell, sc*. Repeat across. Turn. (14 sts)
Row 3: ch 1, *sc, ch 2, dc, ch 2, sc*. Repeat across. Turn. (14 sts)
Row 4: ch 3, *shell, sc, shell, sc*. Repeat across. Turn. (14 sts)`,
  },
  {
    id: "ribbed-blo-panel",
    name: "Knit-Look BLO Ribbing",
    layout: "flat",
    difficulty: "Beginner",
    description: "Stretchy accordion cuff texture worked in Back Loop Only half double crochet.",
    patternText: `Foundation: ch 14 (14 ch)
Row 1: hdc in 3rd ch from hook and in each ch across. Turn. (12 hdc)
Row 2: ch 2, hdc in BLO of each st across. Turn. (12 hdc)
Row 3: ch 2, hdc in BLO of each st across. Turn. (12 hdc)
Row 4: ch 2, hdc in BLO of each st across. Turn. (12 hdc)`,
  },
];
