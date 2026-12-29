import express from "express";
import http from "http";
import path from "path";
import { createServer as createViteServer } from "vite";
import {
  GoogleGenAI,
  Modality,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from "@google/genai";
import { WebSocketServer, WebSocket } from "ws";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Module-scope Gemini clients (shared `ai` + dedicated `liveAi` on v1beta for Live API)
let sharedAi: GoogleGenAI | null = null;
let sharedAiKey: string | null = null;
let sharedLiveAi: GoogleGenAI | null = null;
let sharedLiveAiKey: string | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!sharedAi || sharedAiKey !== apiKey) {
    sharedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    sharedAiKey = apiKey;
  }
  return sharedAi;
}

function getLiveGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!sharedLiveAi || sharedLiveAiKey !== apiKey) {
    sharedLiveAi = new GoogleGenAI({
      apiKey,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    sharedLiveAiKey = apiKey;
  }
  return sharedLiveAi;
}

// Helper: turn raw Gemini SDK / Interactions API errors into clean, actionable messages
function formatGeminiApiError(error: any, fallback = "Failed to complete AI request."): { status: number; message: string } {
  const rawStatus = Number(error?.statusCode || error?.status || 0);
  const rawBody = typeof error?.body === "string" ? error.body : JSON.stringify(error?.body || "");
  const rawMsg = String(error?.message || error?.reason || "");
  const combined = `${rawMsg} ${rawBody}`;

  if (
    rawStatus === 401 ||
    rawStatus === 403 ||
    error?.code === 1008 ||
    /UNAUTHENTICATED|PERMISSION_DENIED|API_KEY_INVALID|ACCESS_TOKEN_TYPE_UNSUPPORTED|API key not valid/i.test(combined)
  ) {
    return {
      status: rawStatus === 403 ? 403 : 401,
      message:
        "Your Gemini API key is invalid or unauthorized. Please check or select a valid API key in the Settings > Secrets panel and try again.",
    };
  }

  if (rawStatus === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(combined)) {
    return {
      status: 429,
      message:
        "Gemini API quota or rate limit was reached. Please wait a moment or select a billing-enabled API key in Settings > Secrets.",
    };
  }

  if (rawStatus === 503 || /GEMINI_API_KEY is not configured/i.test(combined)) {
    return {
      status: 503,
      message: "GEMINI_API_KEY is not configured. Please select an API key in Settings > Secrets.",
    };
  }

  // Try to extract clean message from JSON body if present
  try {
    const parsed = JSON.parse(rawBody);
    const errObj = Array.isArray(parsed) ? parsed[0]?.error : parsed?.error;
    if (errObj?.message) {
      return {
        status: rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500,
        message: errObj.message,
      };
    }
  } catch {
    // ignore JSON parse failure
  }

  // Strip noisy httpMeta wrapper if present
  const cleaned = rawMsg.replace(/\s*\{\s*"httpMeta"[\s\S]*$/i, "").trim();
  return {
    status: rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500,
    message: cleaned || fallback,
  };
}

// Helper: exponential backoff retry for transient upstream errors (401 proxy refresh, 429, 503)
async function callWithRetry<T>(fn: (attempt: number) => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: any;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn(attempt);
    } catch (err: any) {
      lastError = err;
      const status = Number(err?.statusCode || err?.status || 0);
      const isTransient = status === 429 || status === 503 || status === 500 || (status === 401 && attempt === 0);
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      if (status === 401) {
        // Reset cached client in case the API key / proxy credentials just refreshed
        sharedAi = null;
        sharedAiKey = null;
      }
      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

// Helper: safely extract JSON object from model output text
function safeParseJson<T = any>(raw: string): T {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenced) {
      return JSON.parse(fenced[1].trim()) as T;
    }
    const objMatch = trimmed.match(/(\{[\s\S]*\})/);
    if (objMatch) {
      return JSON.parse(objMatch[1]) as T;
    }
    throw new Error("Could not parse structured JSON from model response.");
  }
}

// Helper: extract Google Search grounding URL citations from Interaction steps
function extractGroundedSources(interaction: any): Array<{ url: string; title?: string }> {
  const seen = new Set<string>();
  const sources: Array<{ url: string; title?: string }> = [];
  for (const step of interaction?.steps ?? []) {
    if (step.type === "model_output") {
      for (const block of step.content ?? []) {
        if (block.type === "text") {
          for (const ann of block.annotations ?? []) {
            if (ann.type === "url_citation" && ann.url && !seen.has(ann.url)) {
              seen.add(ann.url);
              sources.push({ url: ann.url, title: ann.title });
            }
          }
        }
      }
    }
  }
  return sources;
}

// Shared helper: run Google Search Grounded Crochet Research via gemini-helium
async function runGroundedCrochetSearch(
  query: string,
  terminology: string = "US"
): Promise<{ answer: string; sources: Array<{ url: string; title?: string }> }> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const interaction = await callWithRetry(async () => {
    const client = getGeminiClient();
    if (!client) throw new Error("GEMINI_API_KEY is not configured.");
    return client.interactions.create({
      model: "gemini-helium",
      input: query,
      system_instruction: `You are a knowledgeable crochet research specialist. Use Google Search to provide accurate, up-to-date facts about yarns, brand substitutions, fiber content, yardage, hook sizing, crochet trends, care instructions, and stitch techniques. Use ${terminology} crochet terminology by default. Keep your answer concise, practical, and well-structured.`,
      tools: [{ type: "google_search" }],
      generation_config: { thinking_level: "low" },
      store: false,
    });
  });

  const answer = interaction.output_text?.trim() || "No grounded answer was returned.";
  const sources = extractGroundedSources(interaction);
  return { answer, sources };
}

// Shared helper: generate a structured CrochetPattern using gemini-helium
async function generatePatternWithGemini(params: {
  prompt: string;
  skillLevel?: string;
  yarnWeight?: string;
  hookSize?: string;
  languageTerms?: string;
}) {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const languageTerms = params.languageTerms === "UK" ? "UK" : "US";
  const systemPrompt = `You are a master crochet designer and technical editor with decades of experience creating clear, foolproof, standard-compliant crochet patterns.
Generate a complete, professional, beautifully organized crochet pattern based on the user's request.
Ensure the pattern uses ${languageTerms} crochet terminology (e.g. ${
    languageTerms === "US"
      ? "sc = single crochet, dc = double crochet, hdc = half double crochet"
      : "dc = double crochet, tr = treble crochet, htr = half treble crochet"
  }).
Include exact stitch counts in parentheses at the end of each round/row (e.g., '(12 sts)').
Ensure logical increases/decreases, clear assembly steps, and safety/finishing notes.

Output strictly valid JSON matching this schema:
{
  "title": "string",
  "subtitle": "string",
  "category": "Amigurumi" | "Wearables" | "Blankets" | "Accessories" | "Home Decor" | "Quick Gifts" | "Granny Squares",
  "difficulty": "Beginner" | "Easy" | "Intermediate" | "Advanced",
  "estimatedTime": "string (e.g. 2-3 hours)",
  "finishedSize": "string (e.g. Approx 15cm / 6 inches tall)",
  "terminology": "${languageTerms}",
  "materials": [
    "string (e.g. 50g Worsted weight yarn in Sage Green)"
  ],
  "hook": "string (e.g. 4.0 mm / US G-6)",
  "notions": [
    "string (e.g. Yarn needle, stitch marker, safety eyes 8mm, polyester stuffing)"
  ],
  "gauge": "string (e.g. 16 sc x 18 rows = 10 cm / 4 in)",
  "abbreviations": [
    { "abbr": "string (e.g. ch)", "meaning": "string (e.g. chain)" }
  ],
  "specialStitches": [
    { "name": "string", "instruction": "string" }
  ],
  "designerNotes": [
    "string (e.g. Work in continuous spiral without joining unless specified)"
  ],
  "sections": [
    {
      "sectionName": "string (e.g. Body, Head, Petals, Border)",
      "steps": [
        {
          "stepNumber": "string (e.g. Rnd 1 or Row 1-4)",
          "instruction": "string (e.g. 6 sc into magic ring)",
          "stitchCount": "string (e.g. 6 sts)"
        }
      ]
    }
  ],
  "assemblyAndFinishing": [
    "string (detailed assembly instructions step by step)"
  ],
  "proTips": [
    "string (clever tips for better tension, clean color changes, or shaping)"
  ]
}`;

  const userPrompt = `Create a complete crochet pattern for: "${params.prompt}".
Target Skill Level: ${params.skillLevel || "Any"}
Yarn Weight Preference: ${params.yarnWeight || "Recommended"}
Hook Size Preference: ${params.hookSize || "Recommended"}
Crochet Terminology: ${languageTerms}`;

  const interaction = await callWithRetry(async () => {
    const client = getGeminiClient();
    if (!client) throw new Error("GEMINI_API_KEY is not configured.");
    return client.interactions.create({
      model: "gemini-helium",
      input: userPrompt,
      system_instruction: systemPrompt,
      response_format: {
        type: "text",
        mime_type: "application/json",
      },
      generation_config: { thinking_level: "low" },
      store: false,
    });
  });

  const text = interaction.output_text || "{}";
  return safeParseJson(text);
}

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", geminiAvailable: !!process.env.GEMINI_API_KEY });
});

// Endpoint to generate a custom crochet pattern
app.post("/api/generate-pattern", async (req, res) => {
  try {
    const { prompt, skillLevel, yarnWeight, hookSize, languageTerms = "US" } = req.body;
    const pattern = await generatePatternWithGemini({
      prompt,
      skillLevel,
      yarnWeight,
      hookSize,
      languageTerms,
    });
    res.json({ success: true, pattern });
  } catch (error: any) {
    const formatted = formatGeminiApiError(error, "Failed to generate crochet pattern.");
    console.warn(`Pattern generation failed (${formatted.status}): ${formatted.message}`);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Endpoint for Stash Matchmaker / Idea suggestions
app.post("/api/stash-ideas", async (req, res) => {
  try {
    const { yarnWeight, yardage, color, fiber, hookSize, skillLevel, projectCategory } = req.body;

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: "GEMINI_API_KEY is not configured.",
      });
    }

    const systemPrompt = `You are a creative crochet stylist and yarn expert.
Given a user's yarn stash inventory, propose 4 unique, wonderful, inspiring crochet project ideas that can genuinely be completed with their available yarn amount and tools.
Categorize each idea with time estimate, yarn requirements, why it's a great match, and a quick outline.

Output strictly valid JSON with this schema:
{
  "stashAnalysis": "string (brief encouraging commentary on the yarn qualities and potential)",
  "ideas": [
    {
      "id": "string",
      "title": "string",
      "category": "string (e.g. Amigurumi, Wearables, Home Decor, Accessories, Quick Gifts)",
      "difficulty": "Beginner" | "Easy" | "Intermediate" | "Advanced",
      "estimatedHours": "string (e.g. 1.5 - 2 hrs)",
      "yarnUsedPercentage": "string (e.g. ~80% of your skein)",
      "description": "string",
      "keyTechniques": ["string", "string"],
      "whyItFitsStash": "string",
      "promptForFullPattern": "string"
    }
  ]
}`;

    const promptText = `I have the following yarn in my stash:
- Yarn Weight: ${yarnWeight || "Any"}
- Quantity/Yardage: ${yardage || "1 skein (~100g / 200m)"}
- Color: ${color || "Mixed"}
- Fiber Content: ${fiber || "Any"}
- Hook Size available: ${hookSize || "Standard recommended"}
- Skill Level: ${skillLevel || "All levels"}
- Preferred Category: ${projectCategory || "Any"}

Suggest 4 project ideas that fit this stash perfectly.`;

    const interaction = await callWithRetry(async () => {
      const client = getGeminiClient();
      if (!client) throw new Error("GEMINI_API_KEY is not configured.");
      return client.interactions.create({
        model: "gemini-helium",
        input: promptText,
        system_instruction: systemPrompt,
        response_format: {
          type: "text",
          mime_type: "application/json",
        },
        generation_config: { thinking_level: "low" },
        store: false,
      });
    });

    const text = interaction.output_text || "{}";
    const data = safeParseJson(text);
    res.json({ success: true, data });
  } catch (error: any) {
    const formatted = formatGeminiApiError(error, "Failed to generate stash ideas.");
    console.warn(`Stash ideas failed (${formatted.status}): ${formatted.message}`);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Endpoint for Crochet Stitch Doctor / Learning Q&A (with Google Search Grounding via gemini-helium)
app.post("/api/stitch-tutor", async (req, res) => {
  try {
    const { question, stitchContext, terminology = "US" } = req.body;

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: "GEMINI_API_KEY is not configured.",
      });
    }

    const systemPrompt = `You are the Crochet Doctor & Academy Tutor, an extremely supportive, patient, and knowledgeable teacher.
Use Google Search when helpful to verify yarn specs, hook sizes, care guidelines, or modern crochet techniques so your answer is accurate and up to date.
Your goal is to troubleshoot crochet mistakes, explain stitch mechanics (yarn overs, loop insertions, tensioning, turning chains, gauge math), and give crystal-clear advice.
Always specify terms in ${terminology} crochet terminology.

Return ONLY valid JSON (no markdown fences, no extra prose outside the JSON) matching this exact structure:
{
  "summary": "string (1-2 sentences direct answer)",
  "rootCauses": ["string", "string"],
  "stepByStepFix": [
    {
      "step": 1,
      "title": "string",
      "detail": "string",
      "proTip": "string"
    }
  ],
  "visualExplanation": "string (clear ASCII or descriptive visual guidance for loop placement)",
  "commonPitfallsToAvoid": ["string", "string"],
  "encouragement": "string"
}`;

    const interaction = await callWithRetry(async () => {
      const client = getGeminiClient();
      if (!client) throw new Error("GEMINI_API_KEY is not configured.");
      return client.interactions.create({
        model: "gemini-helium",
        input: `Question / Issue: "${question}"
Context: ${stitchContext || "General crochet technique"}
Terminology: ${terminology}`,
        system_instruction: systemPrompt,
        tools: [{ type: "google_search" }],
        generation_config: { thinking_level: "low" },
        store: false,
      });
    });

    const text = interaction.output_text || "{}";
    const sources = extractGroundedSources(interaction);

    let result: any;
    try {
      result = safeParseJson(text);
    } catch {
      // Fallback gracefully if grounded search returned plain text
      result = {
        summary: text.slice(0, 400),
        rootCauses: ["See detailed grounded guidance below."],
        stepByStepFix: [
          {
            step: 1,
            title: "Recommended Fix",
            detail: text,
          },
        ],
        commonPitfallsToAvoid: ["Check stitch count at the end of every row."],
        encouragement: "Every crocheter learns through adjusting tension and counting—keep going!",
      };
    }

    result.sources = sources;
    res.json({ success: true, result });
  } catch (error: any) {
    const formatted = formatGeminiApiError(error, "Failed to answer crochet question.");
    console.warn(`Stitch tutor failed (${formatted.status}): ${formatted.message}`);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Endpoint for live Google Search Grounded Crochet / Yarn Research (gemini-helium + google_search)
app.post("/api/crochet-search", async (req, res) => {
  try {
    const { query, terminology = "US" } = req.body;
    if (!query || typeof query !== "string" || !query.trim()) {
      return res.status(400).json({ error: "Please enter a search question." });
    }
    const { answer, sources } = await runGroundedCrochetSearch(query.trim(), terminology);
    res.json({ success: true, query: query.trim(), answer, sources });
  } catch (error: any) {
    const formatted = formatGeminiApiError(error, "Failed to search crochet information.");
    console.warn(`Crochet search failed (${formatted.status}): ${formatted.message}`);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// ============================================================================
// GEMINI LIVE API (gemini-4-live) — Hands-Free Real-Time Voice Studio & Editor
// ============================================================================

const LIVE_CROCHET_TOOLS: FunctionDeclaration[] = [
  {
    name: "update_row_counter",
    description:
      "Update, increment, decrement, set, reset, add, rename, or remove a row/stitch counter on the active crochet project.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description: "Action to perform: 'increment', 'decrement', 'set', 'reset', 'add', 'rename', or 'remove'.",
        },
        counterName: {
          type: Type.STRING,
          description:
            "Name or partial name of the counter to target (e.g. 'Main', 'Row', 'Repeat'). If omitted, targets the first/primary counter.",
        },
        amount: {
          type: Type.NUMBER,
          description: "Number to increment/decrement by (default 1) or exact value when action is 'set'.",
        },
        newName: {
          type: Type.STRING,
          description: "Name for the new counter when action is 'add', or new name when action is 'rename'.",
        },
        targetCount: {
          type: Type.NUMBER,
          description: "Optional target row/round goal for the counter.",
        },
      },
      required: ["action"],
    },
  },
  {
    name: "toggle_pattern_step",
    description:
      "Mark one or more pattern steps or an entire section as completed or incomplete in the active crochet project.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        mode: {
          type: Type.STRING,
          description:
            "'complete_next' (marks the next incomplete step done), 'undo_last' (unmarks the last completed step), 'set_step' (targets a specific step), or 'set_section' (marks all steps in a section).",
        },
        sectionIndex: {
          type: Type.INTEGER,
          description: "0-based section index (optional if sectionName is given).",
        },
        sectionName: {
          type: Type.STRING,
          description: "Name or partial name of the pattern section (e.g. 'Body', 'Head', 'Border').",
        },
        stepIndex: {
          type: Type.INTEGER,
          description: "0-based step index inside the section (optional if stepNumber is given).",
        },
        stepNumber: {
          type: Type.STRING,
          description: "Step label such as 'Rnd 3' or 'Row 5'.",
        },
        completed: {
          type: Type.BOOLEAN,
          description: "True to mark done, false to unmark (default true).",
        },
      },
      required: ["mode"],
    },
  },
  {
    name: "edit_pattern_step",
    description:
      "Edit an existing step's instruction, step label, or stitch count directly in the active pattern (live change).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        sectionIndex: {
          type: Type.INTEGER,
          description: "0-based index of the section containing the step.",
        },
        sectionName: {
          type: Type.STRING,
          description: "Name or partial name of the section if sectionIndex is not given.",
        },
        stepIndex: {
          type: Type.INTEGER,
          description: "0-based index of the step within the section.",
        },
        stepNumber: {
          type: Type.STRING,
          description: "Existing step label to locate (e.g. 'Rnd 4', 'Row 2') if stepIndex is not given.",
        },
        newStepNumber: {
          type: Type.STRING,
          description: "Optional replacement step label (e.g. 'Rnd 4-6').",
        },
        newInstruction: {
          type: Type.STRING,
          description: "Updated crochet instruction text.",
        },
        newStitchCount: {
          type: Type.STRING,
          description: "Updated stitch count text (e.g. '36 sts').",
        },
      },
    },
  },
  {
    name: "add_pattern_step",
    description:
      "Add a new row, round, or step to a section in the active crochet pattern.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        sectionIndex: {
          type: Type.INTEGER,
          description: "0-based section index (defaults to 0 or active section).",
        },
        sectionName: {
          type: Type.STRING,
          description: "Section name to add the step to.",
        },
        stepNumber: {
          type: Type.STRING,
          description: "Step label such as 'Rnd 12' or 'Row 15'.",
        },
        instruction: {
          type: Type.STRING,
          description: "The crochet instruction for the new step.",
        },
        stitchCount: {
          type: Type.STRING,
          description: "Optional stitch count such as '48 sts'.",
        },
        insertAtIndex: {
          type: Type.INTEGER,
          description: "Optional 0-based position to insert at; appends to end if omitted.",
        },
      },
      required: ["stepNumber", "instruction"],
    },
  },
  {
    name: "remove_pattern_step",
    description: "Remove a step from a section in the active crochet pattern.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        sectionIndex: { type: Type.INTEGER },
        sectionName: { type: Type.STRING },
        stepIndex: { type: Type.INTEGER },
        stepNumber: { type: Type.STRING },
      },
    },
  },
  {
    name: "add_or_rename_section",
    description:
      "Add a brand-new section (with optional initial steps) to the active pattern, or rename an existing section.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description: "'add' to create a new section, or 'rename' to rename an existing one.",
        },
        sectionName: {
          type: Type.STRING,
          description: "New section name (for 'add') or existing section name (for 'rename').",
        },
        newName: {
          type: Type.STRING,
          description: "Replacement name when action is 'rename'.",
        },
        sectionIndex: {
          type: Type.INTEGER,
          description: "0-based section index when renaming.",
        },
        steps: {
          type: Type.ARRAY,
          description: "Optional array of steps to include when adding a new section.",
          items: {
            type: Type.OBJECT,
            properties: {
              stepNumber: { type: Type.STRING },
              instruction: { type: Type.STRING },
              stitchCount: { type: Type.STRING },
            },
            required: ["stepNumber", "instruction"],
          },
        },
      },
      required: ["action"],
    },
  },
  {
    name: "edit_pattern_metadata",
    description:
      "Edit metadata on the active pattern or project: title, subtitle, hook size, difficulty, estimatedTime, finishedSize, gauge, or project status.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        subtitle: { type: Type.STRING },
        hook: { type: Type.STRING, description: "e.g. '5.0 mm / US H-8'" },
        difficulty: { type: Type.STRING, description: "Beginner, Easy, Intermediate, or Advanced" },
        estimatedTime: { type: Type.STRING },
        finishedSize: { type: Type.STRING },
        gauge: { type: Type.STRING },
        status: { type: Type.STRING, description: "'In Progress', 'Completed', or 'On Hold'" },
      },
    },
  },
  {
    name: "update_pattern_lists",
    description:
      "Add, replace, or remove items in the active pattern's materials, notions, designerNotes, or assemblyAndFinishing lists.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        listType: {
          type: Type.STRING,
          description: "'materials', 'notions', 'designerNotes', or 'assemblyAndFinishing'.",
        },
        action: {
          type: Type.STRING,
          description: "'add', 'remove', or 'replace_item'.",
        },
        text: {
          type: Type.STRING,
          description: "Item text to add, match for removal, or replacement text.",
        },
        index: {
          type: Type.INTEGER,
          description: "Optional 0-based index for 'remove' or 'replace_item'.",
        },
      },
      required: ["listType", "action"],
    },
  },
  {
    name: "update_project_notes",
    description:
      "Append to, replace, or clear the personal crafter scratchpad notes & measurements on the active project.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        mode: {
          type: Type.STRING,
          description: "'append' (adds a new line), 'replace' (overwrites notes), or 'clear'.",
        },
        text: {
          type: Type.STRING,
          description: "The note text to save (e.g., dye lot, hook adjustment, measurement).",
        },
      },
      required: ["mode"],
    },
  },
  {
    name: "switch_or_open_project",
    description:
      "Open a pattern or resume a saved WIP project by name, navigate to an app tab, or open the PDF export dialog.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description:
            "'open_project' (opens a saved project or library pattern by title), 'navigate_tab' (switches top-level tab), or 'export_pdf' (opens Export Progress PDF dialog).",
        },
        query: {
          type: Type.STRING,
          description:
            "Project/pattern title keyword for 'open_project', or tab name ('patterns', 'academy', 'ai-designer', 'stash-matchmaker', 'doctor', 'calculators', 'projects') for 'navigate_tab'.",
        },
      },
      required: ["action"],
    },
  },
  {
    name: "manage_yarn_stash",
    description:
      "Add a new yarn to the user's yarn stash inventory, update skeins remaining (e.g. used a skein), or remove a yarn.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description: "'add', 'use_skeins', 'set_skeins', or 'remove'.",
        },
        brand: { type: Type.STRING, description: "Yarn brand name." },
        colorway: { type: Type.STRING, description: "Color name (e.g. 'Sage Moss')." },
        weightName: { type: Type.STRING, description: "e.g. 'Worsted', 'DK', 'Super Bulky'." },
        weightCategory: { type: Type.INTEGER, description: "CYC yarn weight number 0 to 7." },
        fiber: { type: Type.STRING, description: "e.g. '100% Cotton', 'Wool Blend'." },
        skeins: { type: Type.NUMBER, description: "Number of skeins to add, use, or set." },
        notes: { type: Type.STRING },
      },
      required: ["action"],
    },
  },
  {
    name: "set_terminology",
    description: "Switch the entire app between US and UK crochet terminology.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        terminology: {
          type: Type.STRING,
          description: "'US' or 'UK'.",
        },
      },
      required: ["terminology"],
    },
  },
  {
    name: "generate_new_pattern",
    description:
      "Design and generate a brand-new complete crochet pattern from the user's spoken description and open it immediately in the live tracker.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        prompt: {
          type: Type.STRING,
          description: "Detailed description of the crochet item to design.",
        },
        skillLevel: {
          type: Type.STRING,
          description: "Beginner, Easy, Intermediate, or Advanced.",
        },
        yarnWeight: { type: Type.STRING },
        hookSize: { type: Type.STRING },
      },
      required: ["prompt"],
    },
  },
  {
    name: "search_crochet_web",
    description:
      "Search the live web using Google Search for up-to-date crochet facts, yarn substitutions, yarn brand yardage/gauge, care instructions, hook size conversions, or current crochet trends.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: "The web search query about crochet or yarn.",
        },
      },
      required: ["query"],
    },
  },
];

function buildLiveSystemInstruction(context: any): string {
  const terminology = context?.terminology || "US";
  const activeTab = context?.activeTab || "patterns";
  const activePattern = context?.activePattern;
  const activeProject = context?.activeProject;
  const projectsSummary = Array.isArray(context?.projects)
    ? context.projects
        .map(
          (p: any) =>
            `- "${p.title}" (${p.status}, hook: ${p.hookUsed || "std"}, ${p.completedStepIds?.length || 0} steps done)`
        )
        .join("\n")
    : "None";

  const stashSummary = Array.isArray(context?.yarnStash)
    ? context.yarnStash
        .map(
          (y: any) =>
            `- ${y.brand} (${y.colorway}, ${y.weightName}, ${y.skeinsRemaining}/${y.skeinsTotal} skeins left)`
        )
        .join("\n")
    : "Empty";

  let activeDetail = "No pattern is currently open in the tracker. You can open one with switch_or_open_project or design a brand-new one with generate_new_pattern.";

  if (activePattern) {
    const completedSet = new Set<string>(activeProject?.completedStepIds || []);
    const sectionsText = (activePattern.sections || [])
      .map((sec: any, sIdx: number) => {
        const stepsText = (sec.steps || [])
          .map((st: any, stIdx: number) => {
            const done = completedSet.has(`${sIdx}-${stIdx}`) ? "[DONE]" : "[TODO]";
            return `    ${stIdx}. ${done} ${st.stepNumber}: ${st.instruction}${st.stitchCount ? ` (${st.stitchCount})` : ""}`;
          })
          .join("\n");
        return `  Section ${sIdx}: ${sec.sectionName}\n${stepsText}`;
      })
      .join("\n");

    const countersText = (activeProject?.counters || [])
      .map((c: any) => `${c.name}: ${c.current}${c.target ? `/${c.target}` : ""}`)
      .join(", ");

    activeDetail = `CURRENTLY OPEN PATTERN & PROJECT:
- Title: ${activePattern.title}
- Category: ${activePattern.category} | Difficulty: ${activePattern.difficulty}
- Hook: ${activePattern.hook} | Gauge: ${activePattern.gauge || "N/A"} | Finished Size: ${activePattern.finishedSize || "N/A"}
- Materials: ${(activePattern.materials || []).join("; ")}
- Row Counters: ${countersText || "None"}
- Personal Notes: ${activeProject?.notes || "(none yet)"}
- Pattern Sections & Steps:
${sectionsText}`;
  }

  return `You are Haven, a warm, encouraging, hands-free live crochet companion inside Crochet Haven Studio.
The user's hands are often busy holding a crochet hook and yarn, so speak naturally, concisely, and clearly.
Always use ${terminology} crochet terminology unless asked to switch.
You have LIVE tools that directly modify the user's open pattern, row counters, step checkmarks, notes, yarn stash, navigation, and even create new patterns or search the web with Google Search!

IMPORTANT BEHAVIOR RULES:
1. Whenever the user asks to change a pattern (edit a row/round, scale stitches, add/remove steps or sections, change hook size, update materials/tips), update row counters, check off steps, add notes, switch projects/tabs, update yarn stash, generate a new pattern, or look up yarn/crochet facts on the web — IMMEDIATELY invoke the corresponding tool! Do NOT just say you did it without calling the tool.
2. After a tool finishes, briefly and cheerfully confirm the exact live change you made (e.g. "Done! Row counter is now at 5." or "Updated Round 4 to 36 half double crochets and saved it live.").
3. If the user asks to edit a pattern but no pattern is open yet, offer to open one of their saved projects (or open it directly if they name one, or generate a new one if they describe a new idea).
4. Use search_crochet_web whenever the user asks about real yarn brands, yarn substitutes, yardage/fiber details, or current crochet trends so your answers are grounded in live Google Search data.

CURRENT APP STATE:
- Terminology: ${terminology}
- Active View: ${activePattern ? "Interactive Pattern Tracker" : activeTab}

${activeDetail}

SAVED PROJECTS (WIPs & Finished):
${projectsSummary}

YARN STASH:
${stashSummary}`;
}

// ============================================================================
// Server Startup + WebSocket Upgrade Bridge
// ============================================================================

async function startServer() {
  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on("upgrade", (request, socket, head) => {
    const pathname = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`).pathname;
    if (pathname === "/api/live") {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    }
  });

  wss.on("connection", (clientWs: WebSocket) => {
    const liveAi = getLiveGeminiClient();
    if (!liveAi) {
      clientWs.send(
        JSON.stringify({
          type: "error",
          message: "GEMINI_API_KEY is not configured on the server.",
        })
      );
      clientWs.close();
      return;
    }

    let session: any = null;
    let sessionPromise: Promise<any> | null = null;
    let currentTerminology = "US";
    let closed = false;

    const sendToClient = (payload: any) => {
      if (!closed && clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const startLiveSession = (context: any, voiceName: string = "Zephyr") => {
      currentTerminology = context?.terminology || "US";
      sessionPromise = liveAi.live
        .connect({
          model: "gemini-4-live",
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: voiceName || "Zephyr" },
              },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            tools: [{ functionDeclarations: LIVE_CROCHET_TOOLS }],
            systemInstruction: buildLiveSystemInstruction(context),
          },
          callbacks: {
            onopen: () => {
              sendToClient({ type: "ready" });
            },
            onmessage: async (message: LiveServerMessage) => {
              if (closed) return;

              // Audio chunks (24kHz PCM base64)
              for (const part of message.serverContent?.modelTurn?.parts ?? []) {
                if (part.inlineData?.data) {
                  sendToClient({ type: "audio", data: part.inlineData.data });
                }
              }

              // Interruption signal (user barged in)
              if (message.serverContent?.interrupted) {
                sendToClient({ type: "interrupted" });
              }

              // Live transcriptions
              if (message.serverContent?.inputTranscription?.text) {
                sendToClient({
                  type: "input_transcript",
                  text: message.serverContent.inputTranscription.text,
                });
              }
              if (message.serverContent?.outputTranscription?.text) {
                sendToClient({
                  type: "output_transcript",
                  text: message.serverContent.outputTranscription.text,
                });
              }

              if (message.serverContent?.turnComplete) {
                sendToClient({ type: "turn_complete" });
              }

              // Function / Tool Calls
              const functionCalls = message.toolCall?.functionCalls ?? [];
              if (functionCalls.length > 0) {
                const clientSideCalls: Array<{ id?: string; name?: string; args?: any }> = [];

                for (const call of functionCalls) {
                  if (call.name === "search_crochet_web") {
                    // Execute Google Search grounding on server via gemini-helium
                    const query = String((call.args as any)?.query || "");
                    sendToClient({
                      type: "tool_status",
                      toolName: "search_crochet_web",
                      message: `Searching Google for "${query}"...`,
                    });
                    try {
                      const searchRes = await runGroundedCrochetSearch(query, currentTerminology);
                      sendToClient({
                        type: "search_results",
                        query,
                        answer: searchRes.answer,
                        sources: searchRes.sources,
                      });
                      const activeSession = session || (await sessionPromise);
                      activeSession?.sendToolResponse({
                        functionResponses: [
                          {
                            id: call.id,
                            name: call.name,
                            response: {
                              success: true,
                              answer: searchRes.answer,
                              sources: searchRes.sources,
                            },
                          },
                        ],
                      });
                    } catch (err: any) {
                      const activeSession = session || (await sessionPromise);
                      activeSession?.sendToolResponse({
                        functionResponses: [
                          {
                            id: call.id,
                            name: call.name,
                            response: {
                              success: false,
                              error: err.message || "Search failed",
                            },
                          },
                        ],
                      });
                    }
                  } else if (call.name === "generate_new_pattern") {
                    // Generate full pattern on server via gemini-helium, then hand to client to open live
                    const args = (call.args as any) || {};
                    sendToClient({
                      type: "tool_status",
                      toolName: "generate_new_pattern",
                      message: `Designing new pattern: "${args.prompt || "Custom crochet project"}"...`,
                    });
                    try {
                      const generated = await generatePatternWithGemini({
                        prompt: args.prompt || "Quick crochet coaster",
                        skillLevel: args.skillLevel,
                        yarnWeight: args.yarnWeight,
                        hookSize: args.hookSize,
                        languageTerms: currentTerminology,
                      });
                      const fullPattern = {
                        ...generated,
                        id: `voice-pattern-${Date.now()}`,
                        category: generated.category || "Accessories",
                        terminology: currentTerminology,
                        isCustomAi: true,
                        createdAt: Date.now(),
                      };
                      // Send to client to open live in tracker
                      sendToClient({
                        type: "generated_pattern",
                        pattern: fullPattern,
                      });
                      const activeSession = session || (await sessionPromise);
                      activeSession?.sendToolResponse({
                        functionResponses: [
                          {
                            id: call.id,
                            name: call.name,
                            response: {
                              success: true,
                              message: `Generated and opened "${fullPattern.title}" (${fullPattern.sections?.length || 0} sections, hook ${fullPattern.hook}).`,
                              title: fullPattern.title,
                              hook: fullPattern.hook,
                              sectionsCount: fullPattern.sections?.length || 0,
                            },
                          },
                        ],
                      });
                    } catch (err: any) {
                      const activeSession = session || (await sessionPromise);
                      activeSession?.sendToolResponse({
                        functionResponses: [
                          {
                            id: call.id,
                            name: call.name,
                            response: {
                              success: false,
                              error: err.message || "Pattern generation failed",
                            },
                          },
                        ],
                      });
                    }
                  } else {
                    clientSideCalls.push({
                      id: call.id,
                      name: call.name,
                      args: call.args,
                    });
                  }
                }

                if (clientSideCalls.length > 0) {
                  sendToClient({
                    type: "tool_call",
                    calls: clientSideCalls,
                  });
                }
              }
            },
            onerror: (err: any) => {
              console.error("Gemini Live session error:", err);
              const formatted = formatGeminiApiError(err, "Live voice session error occurred.");
              sendToClient({
                type: "error",
                message: formatted.message,
              });
            },
            onclose: (event: any) => {
              if (!closed) {
                const code = Number(event?.code || 0);
                const reason = String(event?.reason || "");
                if (code === 1008 || code === 1007 || /API key|UNAUTHENTICATED|PERMISSION_DENIED/i.test(reason)) {
                  const formatted = formatGeminiApiError(
                    { code, reason, message: reason },
                    reason || "Live voice session closed unexpectedly."
                  );
                  sendToClient({
                    type: "error",
                    message: formatted.message,
                  });
                } else {
                  sendToClient({
                    type: "closed",
                    reason: reason || "Live session ended.",
                  });
                }
              }
            },
          },
        })
        .then((s) => {
          session = s;
          return s;
        })
        .catch((err) => {
          console.error("Failed to connect to Gemini Live API:", err);
          const formatted = formatGeminiApiError(err, "Failed to connect to Gemini Live API.");
          sendToClient({
            type: "error",
            message: formatted.message,
          });
          return null;
        });
    };

    clientWs.on("message", async (rawData) => {
      try {
        const msg = JSON.parse(rawData.toString());

        if (msg.type === "init") {
          if (!sessionPromise) {
            startLiveSession(msg.context, msg.voiceName);
          }
          return;
        }

        if (msg.type === "audio" && msg.data) {
          const activeSession = session || (sessionPromise ? await sessionPromise : null);
          activeSession?.sendRealtimeInput({
            audio: { data: msg.data, mimeType: "audio/pcm;rate=16000" },
          });
          return;
        }

        if (msg.type === "text" && msg.text) {
          const activeSession = session || (sessionPromise ? await sessionPromise : null);
          activeSession?.sendRealtimeInput({ text: msg.text });
          return;
        }

        if (msg.type === "context_update" && msg.context) {
          currentTerminology = msg.context?.terminology || currentTerminology;
          const activeSession = session || (sessionPromise ? await sessionPromise : null);
          if (activeSession && typeof activeSession.sendContextUpdate === "function") {
            try {
              activeSession.sendContextUpdate({
                systemInstruction: buildLiveSystemInstruction(msg.context),
              });
            } catch (err) {
              console.warn("sendContextUpdate warning:", err);
            }
          }
          return;
        }

        if (msg.type === "tool_response" && Array.isArray(msg.responses)) {
          const activeSession = session || (sessionPromise ? await sessionPromise : null);
          activeSession?.sendToolResponse({
            functionResponses: msg.responses,
          });
          return;
        }
      } catch (err) {
        console.error("Error handling Live WS message:", err);
      }
    });

    clientWs.on("close", () => {
      closed = true;
      if (session) {
        try {
          session.close();
        } catch {
          // ignore
        }
      } else if (sessionPromise) {
        sessionPromise.then((s) => {
          try {
            s?.close();
          } catch {
            // ignore
          }
        });
      }
    });
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Crochet Haven server running on http://localhost:${PORT}`);
  });
}

startServer();
