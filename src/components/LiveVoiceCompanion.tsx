import React, { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Volume2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Send,
  Wand2,
  X,
  Loader2,
} from "lucide-react";
import { CrochetPattern, SearchSource, VoiceActionLog } from "../types";
import { LiveAppSnapshot } from "../utils/liveToolExecutor";

interface TranscriptEntry {
  id: string;
  role: "user" | "assistant" | "system";
  text: string;
  timestamp: number;
}

interface Props {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  appSnapshot: LiveAppSnapshot;
  onConnectionChange: (connected: boolean) => void;
  onExecuteToolCall: (
    toolName: string,
    args: Record<string, any>
  ) => {
    response: Record<string, any>;
    summary: string;
    status: "success" | "error";
    highlightTarget?: string;
  };
  onPatternGeneratedByVoice: (pattern: CrochetPattern) => void;
}

const PRESET_VOICES = [
  { id: "Zephyr", label: "Zephyr (Warm & Clear)" },
  { id: "Aoede", label: "Aoede (Friendly & Calm)" },
  { id: "Kore", label: "Kore (Bright & Upbeat)" },
  { id: "Puck", label: "Puck (Playful & Expressive)" },
  { id: "Charon", label: "Charon (Deep & Steady)" },
];

function downsampleBuffer(
  buffer: Float32Array,
  inputRate: number,
  targetRate: number
): Float32Array {
  if (inputRate === targetRate) return buffer;
  const ratio = inputRate / targetRate;
  const newLength = Math.round(buffer.length / ratio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
      accum += buffer[i];
      count++;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return result;
}

function float32ToPcm16Base64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToFloat32Pcm24k(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2));
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

export const LiveVoiceCompanion: React.FC<Props> = ({
  isOpen,
  onOpenChange,
  appSnapshot,
  onConnectionChange,
  onExecuteToolCall,
  onPatternGeneratedByVoice,
}) => {
  const [status, setStatus] = useState<"idle" | "connecting" | "connected" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [voiceName, setVoiceName] = useState("Zephyr");
  const [micLevel, setMicLevel] = useState(0);
  const [isModelSpeaking, setIsModelSpeaking] = useState(false);
  const [activeToolStatus, setActiveToolStatus] = useState<string | null>(null);
  const [quickText, setQuickText] = useState("");
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [actionLogs, setActionLogs] = useState<VoiceActionLog[]>([]);
  const [latestSources, setLatestSources] = useState<{ query: string; sources: SearchSource[] } | null>(null);

  // Refs for audio & WebSocket callbacks (avoids stale closures inside onaudioprocess / ws.onmessage)
  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isMutedRef = useRef<boolean>(false);
  const statusRef = useRef<string>("idle");
  const snapshotRef = useRef<LiveAppSnapshot>(appSnapshot);
  const executeToolRef = useRef(onExecuteToolCall);
  const patternGenRef = useRef(onPatternGeneratedByVoice);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  snapshotRef.current = appSnapshot;
  executeToolRef.current = onExecuteToolCall;
  patternGenRef.current = onPatternGeneratedByVoice;
  isMutedRef.current = isMuted;
  statusRef.current = status;

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcripts, actionLogs]);

  // Push live context updates to Gemini Live when pattern/project/tab changes while connected
  useEffect(() => {
    if (status !== "connected" || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      return;
    }
    const timer = setTimeout(() => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: "context_update",
            context: buildCompactContext(snapshotRef.current),
          })
        );
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [
    status,
    appSnapshot.terminology,
    appSnapshot.activeTab,
    appSnapshot.activePattern,
    appSnapshot.activeProject,
    appSnapshot.projects.length,
    appSnapshot.yarnStash.length,
  ]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnectSession();
    };
  }, []);

  function buildCompactContext(snap: LiveAppSnapshot) {
    return {
      terminology: snap.terminology,
      activeTab: snap.activeTab,
      activePattern: snap.activePattern,
      activeProject: snap.activeProject,
      projects: snap.projects.map((p) => ({
        id: p.id,
        title: p.title,
        status: p.status,
        hookUsed: p.hookUsed,
        completedStepIds: p.completedStepIds,
      })),
      yarnStash: snap.yarnStash,
    };
  }

  const stopOutputPlayback = () => {
    activeSourcesRef.current.forEach((node) => {
      try {
        node.stop();
      } catch {
        // ignore
      }
    });
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    setIsModelSpeaking(false);
  };

  const playAudioChunk = (base64Audio: string) => {
    try {
      if (!outputAudioCtxRef.current || outputAudioCtxRef.current.state === "closed") {
        outputAudioCtxRef.current = new AudioContext({ sampleRate: 24000 });
      }
      const ctx = outputAudioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const pcmFloat32 = base64ToFloat32Pcm24k(base64Audio);
      if (pcmFloat32.length === 0) return;

      const buffer = ctx.createBuffer(1, pcmFloat32.length, 24000);
      buffer.getChannelData(0).set(pcmFloat32);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);

      const now = ctx.currentTime;
      const startTime = Math.max(now + 0.01, nextStartTimeRef.current);
      nextStartTimeRef.current = startTime + buffer.duration;

      activeSourcesRef.current.add(source);
      setIsModelSpeaking(true);

      source.onended = () => {
        activeSourcesRef.current.delete(source);
        if (activeSourcesRef.current.size === 0) {
          setIsModelSpeaking(false);
        }
      };

      source.start(startTime);
    } catch (err) {
      console.error("Audio playback error:", err);
    }
  };

  const appendTranscript = (role: "user" | "assistant" | "system", chunk: string) => {
    if (!chunk.trim()) return;
    setTranscripts((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === role && Date.now() - last.timestamp < 5000) {
        const merged = [...prev];
        merged[merged.length - 1] = {
          ...last,
          text: `${last.text}${chunk.startsWith(" ") || last.text.endsWith(" ") ? "" : " "}${chunk}`.replace(/\s+/g, " "),
          timestamp: Date.now(),
        };
        return merged;
      }
      return [
        ...prev.slice(-24),
        {
          id: `${Date.now()}-${Math.random()}`,
          role,
          text: chunk.trim(),
          timestamp: Date.now(),
        },
      ];
    });
  };

  const cleanupMediaAndSocket = () => {
    stopOutputPlayback();
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {
        // ignore
      }
      sourceNodeRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (inputAudioCtxRef.current) {
      inputAudioCtxRef.current.close().catch(() => {});
      inputAudioCtxRef.current = null;
    }
    if (outputAudioCtxRef.current) {
      outputAudioCtxRef.current.close().catch(() => {});
      outputAudioCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
    setMicLevel(0);
    setActiveToolStatus(null);
    onConnectionChange(false);
  };

  const disconnectSession = () => {
    cleanupMediaAndSocket();
    setStatus("idle");
  };

  const connectSession = async () => {
    if (status === "connecting" || status === "connected") return;
    setErrorMsg(null);
    setStatus("connecting");
    setActiveToolStatus(null);

    try {
      // 1. Request Microphone Access
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;

      // 2. Prepare Input (16kHz) & Output (24kHz) AudioContexts
      const inputCtx = new AudioContext({ sampleRate: 16000 });
      inputAudioCtxRef.current = inputCtx;
      if (inputCtx.state === "suspended") await inputCtx.resume();

      const outputCtx = new AudioContext({ sampleRate: 24000 });
      outputAudioCtxRef.current = outputCtx;
      if (outputCtx.state === "suspended") await outputCtx.resume();

      // 3. Connect WebSocket to server Live API bridge
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const ws = new WebSocket(`${protocol}//${window.location.host}/api/live`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: "init",
            voiceName,
            context: buildCompactContext(snapshotRef.current),
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);

          if (msg.type === "ready") {
            setStatus("connected");
            onConnectionChange(true);
            setIsMuted(false);

            // Start streaming 16kHz PCM audio from mic
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            sourceNodeRef.current = source;
            processorRef.current = processor;

            processor.onaudioprocess = (e) => {
              if (
                isMutedRef.current ||
                statusRef.current !== "connected" ||
                !wsRef.current ||
                wsRef.current.readyState !== WebSocket.OPEN
              ) {
                setMicLevel(0);
                return;
              }
              const rawChannel = e.inputBuffer.getChannelData(0);
              // Compute mic RMS level for visual meter
              let sum = 0;
              for (let i = 0; i < rawChannel.length; i++) {
                sum += rawChannel[i] * rawChannel[i];
              }
              const rms = Math.sqrt(sum / rawChannel.length);
              setMicLevel(Math.min(1, rms * 6));

              const pcm16k = downsampleBuffer(rawChannel, inputCtx.sampleRate, 16000);
              const base64 = float32ToPcm16Base64(pcm16k);
              wsRef.current.send(JSON.stringify({ type: "audio", data: base64 }));
            };

            source.connect(processor);
            processor.connect(inputCtx.destination);
            return;
          }

          if (msg.type === "audio" && msg.data) {
            playAudioChunk(msg.data);
            return;
          }

          if (msg.type === "interrupted") {
            stopOutputPlayback();
            return;
          }

          if (msg.type === "input_transcript" && msg.text) {
            appendTranscript("user", msg.text);
            return;
          }

          if (msg.type === "output_transcript" && msg.text) {
            appendTranscript("assistant", msg.text);
            return;
          }

          if (msg.type === "tool_status" && msg.message) {
            setActiveToolStatus(msg.message);
            return;
          }

          if (msg.type === "search_results") {
            setActiveToolStatus(null);
            setLatestSources({ query: msg.query, sources: msg.sources || [] });
            setActionLogs((prev) => [
              {
                id: `search-${Date.now()}`,
                toolName: "search_crochet_web",
                summary: `Searched Google: "${msg.query}"`,
                timestamp: Date.now(),
                status: "success",
                sources: msg.sources || [],
              },
              ...prev.slice(0, 14),
            ]);
            return;
          }

          if (msg.type === "generated_pattern" && msg.pattern) {
            setActiveToolStatus(null);
            patternGenRef.current(msg.pattern);
            setActionLogs((prev) => [
              {
                id: `gen-${Date.now()}`,
                toolName: "generate_new_pattern",
                summary: `Created & opened "${msg.pattern.title}"`,
                timestamp: Date.now(),
                status: "success",
              },
              ...prev.slice(0, 14),
            ]);
            return;
          }

          if (msg.type === "tool_call" && Array.isArray(msg.calls)) {
            const responses: Array<{ id?: string; name?: string; response: any }> = [];

            for (const call of msg.calls) {
              const outcome = executeToolRef.current(call.name, call.args || {});
              setActionLogs((prev) => [
                {
                  id: `${call.id || Date.now()}-${Math.random()}`,
                  toolName: call.name,
                  summary: outcome.summary,
                  timestamp: Date.now(),
                  status: outcome.status,
                },
                ...prev.slice(0, 14),
              ]);
              responses.push({
                id: call.id,
                name: call.name,
                response: outcome.response,
              });
            }

            if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
              wsRef.current.send(JSON.stringify({ type: "tool_response", responses }));
            }
            return;
          }

          if (msg.type === "error") {
            cleanupMediaAndSocket();
            setErrorMsg(msg.message || "Voice connection error.");
            setStatus("error");
            return;
          }

          if (msg.type === "closed") {
            if (statusRef.current !== "error") {
              disconnectSession();
            }
            return;
          }
        } catch (err) {
          console.error("Error parsing Live WS message:", err);
        }
      };

      ws.onerror = () => {
        cleanupMediaAndSocket();
        setErrorMsg("Could not connect to Live Voice server.");
        setStatus("error");
      };

      ws.onclose = () => {
        if (statusRef.current === "connected" || statusRef.current === "connecting") {
          disconnectSession();
        }
      };
    } catch (err: any) {
      console.error("Mic/Live connect error:", err);
      setErrorMsg(
        err?.name === "NotAllowedError"
          ? "Microphone permission was denied. Please allow mic access to talk hands-free."
          : err?.message || "Unable to start live voice session."
      );
      setStatus("error");
      onConnectionChange(false);
    }
  };

  const sendQuickCommand = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (status !== "connected" || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      return;
    }
    appendTranscript("user", trimmed);
    wsRef.current.send(JSON.stringify({ type: "text", text: trimmed }));
    setQuickText("");
  };

  const suggestedPrompts = appSnapshot.activePattern
    ? [
        "Add 1 to my row counter",
        "Mark the next step done",
        "Change hook size to 5.0 mm",
        "Add a note: using soft sage cotton",
        "Add a scalloped border step to the end",
        "Search best substitute for Lion Brand Wool-Ease",
      ]
    : [
        "Open my current crochet project",
        "Design a quick beginner chunky mug cozy",
        "Switch to UK crochet terms",
        "Search trending summer crochet bags",
      ];

  // Floating launch button when closed
  if (!isOpen) {
    return (
      <div className="fixed bottom-5 right-5 z-50 print:hidden">
        <button
          onClick={() => onOpenChange(true)}
          className={`group flex items-center gap-2.5 pl-4 pr-5 py-3.5 rounded-full shadow-xl border transition-all hover:scale-105 ${
            status === "connected"
              ? "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-400 ring-4 ring-emerald-400/30"
              : "bg-slate-900 hover:bg-slate-800 text-white border-slate-700"
          }`}
          title="Open Hands-Free Live Voice Companion"
        >
          <span className="relative flex items-center justify-center w-7 h-7 rounded-full bg-amber-500/20">
            {status === "connected" ? (
              <Radio className="w-4 h-4 text-emerald-100 animate-pulse" />
            ) : (
              <Mic className="w-4 h-4 text-amber-400" />
            )}
          </span>
          <div className="text-left">
            <span className="text-xs font-black block leading-tight">
              {status === "connected" ? "Voice Co-Pilot Live" : "Live Voice Studio"}
            </span>
            <span className="text-2xs text-white/70 block leading-tight">
              {status === "connected" ? "Listening & editing live" : "Edit patterns hands-free"}
            </span>
          </div>
        </button>
      </div>
    );
  }

  // Minimized dock bar while keeping voice connected & live!
  if (isMinimized) {
    return (
      <div className="fixed bottom-5 right-5 z-50 w-80 sm:w-96 bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700/90 p-3 print:hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                status === "connected"
                  ? isModelSpeaking
                    ? "bg-amber-500 text-slate-950 animate-pulse"
                    : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                  : "bg-slate-800 text-amber-400"
              }`}
            >
              {status === "connected" ? (
                isModelSpeaking ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <Radio className="w-4 h-4 animate-pulse" />
                )
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">
                {status === "connected"
                  ? isModelSpeaking
                    ? "Haven is speaking..."
                    : isMuted
                    ? "Mic Muted"
                    : "Listening live..."
                  : "Live Voice Studio"}
              </div>
              <div className="text-2xs text-slate-400 truncate">
                {actionLogs[0]?.summary ||
                  (appSnapshot.activePattern
                    ? `Editing: ${appSnapshot.activePattern.title}`
                    : "Hands-free crochet assistant")}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {status === "connected" && (
              <>
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className={`p-2 rounded-lg transition-colors ${
                    isMuted
                      ? "bg-rose-500/20 text-rose-300"
                      : "bg-white/10 hover:bg-white/20 text-white"
                  }`}
                  title={isMuted ? "Unmute" : "Mute"}
                >
                  {isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={disconnectSession}
                  className="p-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors"
                  title="End Voice Call"
                >
                  <PhoneOff className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            <button
              onClick={() => setIsMinimized(false)}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              title="Expand panel"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Full Live Voice Companion Panel
  return (
    <div className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] sm:w-[420px] max-h-[82vh] bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden print:hidden">
      {/* Dark Studio Header */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 text-white p-4 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-sm ${
                status === "connected"
                  ? "bg-emerald-500 text-white"
                  : "bg-amber-500/20 text-amber-400 border border-amber-400/30"
              }`}
            >
              {status === "connected" ? (
                <Radio className="w-5 h-5 animate-pulse" />
              ) : (
                <Mic className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="text-sm font-black tracking-tight flex items-center gap-1.5">
                <span>Haven Live Voice</span>
                {status === "connected" && (
                  <span className="text-2xs font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/25 text-emerald-300 border border-emerald-400/30">
                    LIVE
                  </span>
                )}
              </h3>
              <p className="text-2xs text-slate-300 truncate max-w-[220px]">
                {appSnapshot.activePattern
                  ? `Active: ${appSnapshot.activePattern.title}`
                  : "Hands-free pattern & project control"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsMinimized(true)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              title="Minimize (keeps voice live)"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                if (status === "connected") {
                  setIsMinimized(true);
                } else {
                  onOpenChange(false);
                }
              }}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              title={status === "connected" ? "Dock while live" : "Close"}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Voice Waveform + Main Controls */}
        <div className="mt-4 flex items-center justify-between gap-3 bg-white/10 border border-white/10 rounded-2xl p-3">
          {status === "idle" || status === "error" ? (
            <div className="w-full space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-2xs">
                <span className="text-slate-300 font-semibold">Companion Voice:</span>
                <select
                  value={voiceName}
                  onChange={(e) => setVoiceName(e.target.value)}
                  className="bg-slate-800 border border-slate-700 text-white rounded-lg px-2 py-1 text-2xs focus:outline-none focus:ring-1 focus:ring-amber-400"
                >
                  {PRESET_VOICES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={connectSession}
                className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-sm"
              >
                <Mic className="w-4 h-4" />
                <span>Start Live Voice Conversation</span>
              </button>
            </div>
          ) : status === "connecting" ? (
            <div className="w-full py-2 flex items-center justify-center gap-2 text-xs text-amber-300 font-semibold">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Connecting microphone & live voice...</span>
            </div>
          ) : (
            <>
              {/* Live Audio Bars */}
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <div className="flex items-center gap-1 h-7">
                  {[0.4, 0.85, 1, 0.7, 0.5].map((scale, idx) => {
                    const heightPct = isModelSpeaking
                      ? 35 + ((idx * 19 + Date.now() / 120) % 60)
                      : isMuted
                      ? 16
                      : Math.max(18, Math.min(100, micLevel * 100 * scale + 16));
                    return (
                      <span
                        key={idx}
                        style={{ height: `${heightPct}%` }}
                        className={`w-1 rounded-full transition-all duration-100 ${
                          isModelSpeaking
                            ? "bg-amber-400"
                            : isMuted
                            ? "bg-slate-500"
                            : "bg-emerald-400"
                        }`}
                      />
                    );
                  })}
                </div>
                <div className="text-xs min-w-0">
                  <span className="font-bold block text-white truncate">
                    {activeToolStatus
                      ? activeToolStatus
                      : isModelSpeaking
                      ? "Haven is speaking..."
                      : isMuted
                      ? "Microphone Muted"
                      : "Listening — speak anytime"}
                  </span>
                  <span className="text-2xs text-slate-300 block">
                    Changes apply live to your project
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className={`p-2.5 rounded-xl transition-colors ${
                    isMuted
                      ? "bg-rose-500/25 text-rose-200 border border-rose-400/40"
                      : "bg-white/15 hover:bg-white/25 text-white"
                  }`}
                  title={isMuted ? "Unmute microphone" : "Mute microphone"}
                >
                  {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <button
                  onClick={disconnectSession}
                  className="p-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white transition-colors"
                  title="End live session"
                >
                  <PhoneOff className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Scrollable Body: Error, Live Changes Feed, Sources, Transcript */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/60">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Live Changes Applied Feed */}
        {actionLogs.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-2xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Wand2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Live Changes Applied ({actionLogs.length})</span>
            </div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
              {actionLogs.slice(0, 6).map((log) => (
                <div
                  key={log.id}
                  className={`flex items-start gap-2 p-2.5 rounded-xl border text-xs ${
                    log.status === "success"
                      ? "bg-emerald-50/80 border-emerald-200 text-emerald-950"
                      : "bg-rose-50 border-rose-200 text-rose-900"
                  }`}
                >
                  {log.status === "success" ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <span className="font-semibold leading-snug">{log.summary}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Grounded Google Search Sources from Voice */}
        {latestSources && latestSources.sources.length > 0 && (
          <div className="bg-blue-50/80 border border-blue-200 rounded-2xl p-3 space-y-1.5">
            <div className="text-2xs font-bold text-blue-900 uppercase tracking-wider">
              Google Search Sources: "{latestSources.query}"
            </div>
            <div className="flex flex-wrap gap-1.5">
              {latestSources.sources.slice(0, 5).map((src, idx) => (
                <a
                  key={idx}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-blue-200 hover:border-blue-400 text-blue-800 rounded-lg text-2xs font-medium transition-colors max-w-full truncate"
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  <span className="truncate max-w-[160px]">{src.title || src.url}</span>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Live Transcripts */}
        {transcripts.length > 0 ? (
          <div className="space-y-2">
            <div className="text-2xs font-black uppercase tracking-wider text-slate-400">
              Live Conversation
            </div>
            <div className="space-y-2">
              {transcripts.map((entry) => (
                <div
                  key={entry.id}
                  className={`flex ${entry.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] px-3 py-2 rounded-2xl text-xs leading-relaxed ${
                      entry.role === "user"
                        ? "bg-amber-600 text-white rounded-br-sm"
                        : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-2xs"
                    }`}
                  >
                    {entry.text}
                  </div>
                </div>
              ))}
              <div ref={transcriptEndRef} />
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Try saying live commands like:</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {suggestedPrompts.map((prompt, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={status !== "connected"}
                  onClick={() => sendQuickCommand(prompt)}
                  className="text-left text-2xs px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-amber-100 hover:text-amber-950 text-slate-700 font-medium transition-colors disabled:opacity-70 disabled:hover:bg-slate-100"
                  title={
                    status === "connected"
                      ? "Tap to send or speak aloud"
                      : "Start live voice to speak or tap"
                  }
                >
                  “{prompt}”
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Optional Quick Text Input while Connected */}
      {status === "connected" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuickCommand(quickText);
          }}
          className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            placeholder="Or type a live edit command..."
            className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          <button
            type="submit"
            disabled={!quickText.trim()}
            className="p-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white rounded-xl transition-colors"
            title="Send to live session"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      )}
    </div>
  );
};
