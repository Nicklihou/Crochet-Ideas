import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Lazy get Gemini client
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", geminiAvailable: !!process.env.GEMINI_API_KEY });
});

// Endpoint to generate a custom crochet pattern
app.post("/api/generate-pattern", async (req, res) => {
  try {
    const { prompt, skillLevel, yarnWeight, hookSize, languageTerms = "US" } = req.body;

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: "GEMINI_API_KEY is not configured.",
      });
    }

    const systemPrompt = `You are a master crochet designer and technical editor with decades of experience creating clear, foolproof, standard-compliant crochet patterns.
Generate a complete, professional, beautifully organized crochet pattern based on the user's request.
Ensure the pattern uses ${languageTerms} crochet terminology (e.g. ${languageTerms === "US" ? "sc = single crochet, dc = double crochet, hdc = half double crochet" : "dc = double crochet, tr = treble crochet, htr = half treble crochet"}).
Include exact stitch counts in parentheses at the end of each round/row (e.g., '(12 sts)').
Ensure logical increases/decreases, clear assembly steps, and safety/finishing notes.

Output strictly valid JSON matching this schema:
{
  "title": "string",
  "subtitle": "string",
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

    const userPrompt = `Create a complete crochet pattern for: "${prompt}".
Target Skill Level: ${skillLevel || "Any"}
Yarn Weight Preference: ${yarnWeight || "Recommended"}
Hook Size Preference: ${hookSize || "Recommended"}
Crochet Terminology: ${languageTerms}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
      },
    });

    const text = response.text || "{}";
    const pattern = JSON.parse(text);
    res.json({ success: true, pattern });
  } catch (error: any) {
    console.error("Error generating pattern:", error);
    res.status(500).json({ error: error.message || "Failed to generate crochet pattern" });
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

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: promptText,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
      },
    });

    const text = response.text || "{}";
    const data = JSON.parse(text);
    res.json({ success: true, data });
  } catch (error: any) {
    console.error("Error generating stash ideas:", error);
    res.status(500).json({ error: error.message || "Failed to generate ideas" });
  }
});

// Endpoint for Crochet Stitch Doctor / Learning Q&A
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
Your goal is to troubleshoot crochet mistakes, explain stitch mechanics (yarn overs, loop insertions, tensioning, turning chains, gauge math), and give crystal-clear advice.
Always specify terms in ${terminology} crochet terminology.

Output strictly valid JSON with this structure:
{
  "summary": "string (1-2 sentences direct answer)",
  "rootCauses": ["string", "string"],
  "stepByStepFix": [
    {
      "step": "number",
      "title": "string",
      "detail": "string",
      "proTip": "string"
    }
  ],
  "visualExplanation": "string (clear ASCII or descriptive visual guidance for loop placement)",
  "commonPitfallsToAvoid": ["string", "string"],
  "encouragement": "string"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: `Question / Issue: "${question}"
Context: ${stitchContext || "General crochet technique"}
Terminology: ${terminology}`,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
      },
    });

    const text = response.text || "{}";
    const result = JSON.parse(text);
    res.json({ success: true, result });
  } catch (error: any) {
    console.error("Error in stitch tutor:", error);
    res.status(500).json({ error: error.message || "Failed to answer crochet question" });
  }
});

// Vite middleware setup
async function startServer() {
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

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Crochet Haven server running on http://localhost:${PORT}`);
  });
}

startServer();
