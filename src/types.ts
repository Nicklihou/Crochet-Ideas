export type TerminologyType = "US" | "UK";

export type SkillLevel = "Beginner" | "Easy" | "Intermediate" | "Advanced";

export interface SpecialStitch {
  name: string;
  instruction: string;
}

export interface PatternStep {
  stepNumber: string;
  instruction: string;
  stitchCount?: string;
  completed?: boolean;
}

export interface PatternSection {
  sectionName: string;
  steps: PatternStep[];
}

export interface Abbreviation {
  abbr: string;
  meaning: string;
}

export interface CrochetPattern {
  id: string;
  title: string;
  subtitle?: string;
  category: "Amigurumi" | "Wearables" | "Blankets" | "Accessories" | "Home Decor" | "Quick Gifts" | "Granny Squares";
  difficulty: SkillLevel;
  estimatedTime: string;
  finishedSize?: string;
  terminology: TerminologyType;
  image?: string;
  materials: string[];
  hook: string;
  notions: string[];
  gauge?: string;
  abbreviations: Abbreviation[];
  specialStitches?: SpecialStitch[];
  designerNotes: string[];
  sections: PatternSection[];
  assemblyAndFinishing?: string[];
  proTips?: string[];
  isCustomAi?: boolean;
  createdAt?: number;
}

export interface StitchGuideItem {
  id: string;
  nameUS: string;
  nameUK: string;
  abbrUS: string;
  abbrUK: string;
  symbolCode: string;
  difficulty: SkillLevel;
  turningChain: string;
  heightRatio: string;
  description: string;
  whereToInsert: string;
  steps: {
    stepNum: number;
    title: string;
    description: string;
    yarnAction: string; // e.g. "Yarn over (YO)" or "Insert hook under both loops"
  }[];
  commonMistakes: string[];
  bestUsedFor: string[];
  category: "Foundations" | "Basic Stitches" | "Tall Stitches" | "Textures & Clusters" | "Shaping & Increases";
  svgDiagramType: "chain" | "single" | "half-double" | "double" | "treble" | "magic-ring" | "slip-stitch" | "bobble" | "cluster";
}

export interface YarnWeightInfo {
  number: number;
  standardName: string;
  ukAusName: string;
  wpi: string; // wraps per inch
  recommendedHookMm: string;
  recommendedHookUS: string;
  gauge10cm: string;
  idealProjects: string[];
  typicalYardagePer100g: string;
  colorBadge: string;
}

export interface RowCounterState {
  id: string;
  name: string;
  current: number;
  target?: number;
  notes?: string;
}

export interface ActiveProject {
  id: string;
  title: string;
  category: string;
  patternId?: string;
  patternData?: CrochetPattern;
  currentSectionIndex: number;
  currentStepIndex: number;
  completedStepIds: string[]; // e.g., "sec0-step1"
  counters: RowCounterState[];
  notes: string;
  startedAt: string;
  lastWorkedOn: string;
  status: "In Progress" | "Completed" | "On Hold";
  yarnInfo?: {
    brand: string;
    color: string;
    skeinsUsed: number;
  };
  hookUsed: string;
}

export interface YarnStashItem {
  id: string;
  brand: string;
  colorway: string;
  colorHex: string;
  weightCategory: number;
  weightName: string;
  fiber: string;
  skeinsTotal: number;
  skeinsRemaining: number;
  metersPerSkein?: number;
  notes?: string;
}

export interface StashIdea {
  id: string;
  title: string;
  category: string;
  difficulty: SkillLevel;
  estimatedHours: string;
  yarnUsedPercentage: string;
  description: string;
  keyTechniques: string[];
  whyItFitsStash: string;
  promptForFullPattern: string;
}

export interface StashMatchmakerResult {
  stashAnalysis: string;
  ideas: StashIdea[];
}

export interface SearchSource {
  url: string;
  title?: string;
}

export interface GroundedSearchResult {
  query: string;
  answer: string;
  sources: SearchSource[];
}

export interface VoiceActionLog {
  id: string;
  toolName: string;
  summary: string;
  timestamp: number;
  status: "success" | "error";
  sources?: SearchSource[];
}

export interface TroubleshootResult {
  summary: string;
  rootCauses: string[];
  stepByStepFix: {
    step: number;
    title: string;
    detail: string;
    proTip?: string;
  }[];
  visualExplanation?: string;
  commonPitfallsToAvoid: string[];
  encouragement: string;
  sources?: SearchSource[];
}
