import React, { useState } from "react";
import { Sparkles, Stethoscope, Loader2, AlertCircle, CheckCircle2, ArrowRight, HelpCircle, Lightbulb, ExternalLink, Globe } from "lucide-react";
import { TerminologyType, TroubleshootResult } from "../types";

interface Props {
  terminology: TerminologyType;
  initialQuestion?: string;
}

const COMMON_ISSUES = [
  {
    title: "Edges Slanting into Trapezoid",
    prompt: "My flat blanket or scarf rows are slanting inward like a trapezoid instead of straight rectangular sides. Why and how do I fix it?",
    context: "Flat crochet rows / missing end stitches",
  },
  {
    title: "Curling Circle / Bowl Ruffling",
    prompt: "My flat circle is curling upward into a bowl, or ruffling like a potato chip. How do I get flat circles?",
    context: "Circle math and increases",
  },
  {
    title: "Super Tight Tension & Stuck Hook",
    prompt: "My stitches are so tight that I struggle to push the hook through, and my hands hurt. How do I fix tension?",
    context: "Yarn tension and hook gripping",
  },
  {
    title: "Hole in Magic Ring",
    prompt: "My magic ring leaves a hole in the middle that opens up after washing. How to close it permanently?",
    context: "Magic circle technique and tail securing",
  },
  {
    title: "Jagged Color Changes",
    prompt: "How do I change yarn colors in amigurumi and stripes without a jagged step or noticeable jog?",
    context: "Seamless color transitions",
  },
  {
    title: "Stuffing Showing in Amigurumi",
    prompt: "White polyester stuffing is poking through the holes in my amigurumi plushie. What hook and stitch should I use?",
    context: "Amigurumi density and hook down technique",
  },
];

export const CrochetDoctor: React.FC<Props> = ({ terminology, initialQuestion = "" }) => {
  const [question, setQuestion] = useState(initialQuestion);
  const [context, setContext] = useState("General technique");
  const [loading, setLoading] = useState(false);
  const [diagnosis, setDiagnosis] = useState<TroubleshootResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAskDoctor = async (targetQ?: string, targetCtx?: string) => {
    const qToUse = targetQ || question;
    if (!qToUse.trim()) return;

    setLoading(true);
    setError(null);
    setDiagnosis(null);

    try {
      const res = await fetch("/api/stitch-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: qToUse,
          stitchContext: targetCtx || context,
          terminology,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setError(json.error || "Failed to diagnose crochet issue.");
        return;
      }

      setDiagnosis(json.result);
    } catch (err: any) {
      setError(err?.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Clinic Header */}
      <div className="bg-gradient-to-r from-blue-500/10 via-amber-500/10 to-indigo-500/10 border border-blue-200/60 rounded-3xl p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-100 text-blue-900 rounded-full text-xs font-semibold uppercase tracking-wider mb-3">
          <Stethoscope className="w-3.5 h-3.5 text-blue-700" />
          Crochet Doctor & Stitch Academy Tutor
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Diagnose Any Crochet Mistake or Technique
        </h2>
        <p className="text-slate-600 mt-2 text-sm sm:text-base leading-relaxed">
          Ask any question about tension, curling circles, slanted edges, gauge conversions, or tricky pattern steps. Get crystal-clear solutions tailored to {terminology} terms.
        </p>
      </div>

      {/* Quick Prescription Chips */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
        <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-amber-600" /> Quick Diagnostic Fixes
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {COMMON_ISSUES.map((issue, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setQuestion(issue.prompt);
                setContext(issue.context);
                handleAskDoctor(issue.prompt, issue.context);
              }}
              className="text-left p-3.5 bg-slate-50 hover:bg-blue-50/70 border border-slate-200 hover:border-blue-300 rounded-2xl transition-all group"
            >
              <h4 className="font-bold text-xs text-slate-800 group-hover:text-blue-900">{issue.title}</h4>
              <p className="text-2xs text-slate-500 mt-1 line-clamp-2">{issue.prompt}</p>
            </button>
          ))}
        </div>

        {/* Custom Input */}
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            Or describe your specific issue / question:
          </label>
          <textarea
            rows={3}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. My blanket is curling at the corners, and when I count rows I have 38 stitches instead of 42. What should I check?"
            className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white resize-y"
          />

          <button
            type="button"
            disabled={loading || !question.trim()}
            onClick={() => handleAskDoctor()}
            className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl text-sm flex items-center justify-center gap-2 shadow-md hover:shadow-lg disabled:opacity-50 transition-all"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Crochet Doctor is Analyzing Your Stitch Work...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Diagnose & Get Step-by-Step Fix</span>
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

      {/* Diagnosis Outcome Card */}
      {diagnosis && (
        <div className="bg-white border-2 border-blue-300 rounded-3xl p-6 sm:p-8 shadow-lg space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
          {/* Summary */}
          <div className="bg-blue-50/80 border border-blue-200 rounded-2xl p-4 sm:p-5">
            <div className="flex items-center gap-2 text-blue-950 font-black text-base sm:text-lg mb-1">
              <Stethoscope className="w-5 h-5 text-blue-700" />
              <span>Diagnosis Summary</span>
            </div>
            <p className="text-xs sm:text-sm text-blue-900 leading-relaxed font-medium">
              {diagnosis.summary}
            </p>
          </div>

          {/* Root Causes */}
          <div>
            <h4 className="font-bold text-slate-900 text-sm mb-2.5 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600" /> Why This Happens (Root Causes):
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {diagnosis.rootCauses.map((cause, i) => (
                <div key={i} className="flex items-start gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 mt-1.5" />
                  <span>{cause}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Step-by-Step Fix */}
          <div className="space-y-3">
            <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Exact Step-by-Step Fix:
            </h4>

            <div className="space-y-2.5">
              {diagnosis.stepByStepFix.map((step, i) => (
                <div key={i} className="bg-slate-50/70 border border-slate-200 rounded-2xl p-4 text-xs space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-2xs flex items-center justify-center font-bold">
                      {step.step || i + 1}
                    </span>
                    <span>{step.title}</span>
                  </div>
                  <p className="text-slate-700 leading-relaxed pl-7">{step.detail}</p>
                  {step.proTip && (
                    <div className="ml-7 mt-1.5 px-3 py-1.5 bg-amber-100/70 text-amber-900 rounded-lg text-2xs font-semibold">
                      💡 Pro-Tip: {step.proTip}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Visual Explanation if available */}
          {diagnosis.visualExplanation && (
            <div className="bg-slate-900 text-amber-300 font-mono text-xs p-4 rounded-2xl space-y-1 overflow-x-auto">
              <span className="text-white/60 block text-2xs uppercase tracking-wider font-sans">
                Visual Placement Guide:
              </span>
              <p className="whitespace-pre-wrap leading-relaxed">{diagnosis.visualExplanation}</p>
            </div>
          )}

          {/* Common Pitfalls & Encouragement */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
            <div className="bg-rose-50 border border-rose-200/80 rounded-2xl p-4">
              <span className="font-bold text-rose-900 block mb-1.5">Watch Out For:</span>
              <ul className="space-y-1 text-rose-800">
                {diagnosis.commonPitfallsToAvoid.map((p, i) => (
                  <li key={i} className="flex items-center gap-1.5">
                    <span>•</span> {p}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-emerald-50 border border-emerald-200/80 rounded-2xl p-4 flex flex-col justify-center">
              <span className="font-bold text-emerald-900 block mb-1">Crochet Wisdom:</span>
              <p className="text-emerald-800 italic leading-relaxed">{diagnosis.encouragement}</p>
            </div>
          </div>

          {/* Grounded Google Search Sources */}
          {diagnosis.sources && diagnosis.sources.length > 0 && (
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Globe className="w-3.5 h-3.5 text-blue-600" />
                <span>Verified Web Sources (Google Search Grounding)</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {diagnosis.sources.map((src, idx) => (
                  <a
                    key={idx}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded-xl text-xs text-blue-700 font-medium transition-colors"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span className="truncate max-w-[240px]">{src.title || src.url}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
