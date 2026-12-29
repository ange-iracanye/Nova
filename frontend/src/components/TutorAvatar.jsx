import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Mic2, Pause, Play, Settings2, Volume2, X, Glasses, Sparkles } from "lucide-react";
import NovaAvatarStage from "./NovaAvatarStage";
import "./tutor-avatar.css";

const STORAGE_PREFIX = "nova_avatar_preferences:";
const DEFAULTS = {
  style: "human",
  skin: "#D99A75",
  hair: "#26354D",
  hairStyle: "short",
  outfit: "#3978C8",
  accent: "#38BDF8",
  background: "#14243B",
  glasses: false,
  accessory: "none",
  voice: "",
  rate: 1,
  autoSpeak: true,
  depthEnabled: true,
  depth: 1,
};

const PALETTES = {
  skin: ["#F5D0B5", "#E9B995", "#D99A75", "#B87555", "#89543F", "#59392F"],
  hair: ["#172033", "#26354D", "#5C3B2E", "#A66B3F", "#D6B77A", "#C6CBD4", "#8B5CF6"],
  outfit: ["#3978C8", "#6655C8", "#168A80", "#B65E78", "#C17A35", "#334155"],
  accent: ["#38BDF8", "#A78BFA", "#34D399", "#FB7185", "#FBBF24", "#F8FAFC"],
};

function readPreferences(storageKey) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
    return { ...DEFAULTS, ...(saved && typeof saved === "object" ? saved : {}) };
  } catch {
    return { ...DEFAULTS };
  }
}

function savePreferences(next, storageKey) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent("nova-avatar-preferences-changed", {
      detail: { key: storageKey, preferences: next },
    }));
  } catch (error) {
    console.warn("[Nova] Could not save avatar preferences:", error);
  }
}

function cleanForSpeech(value) {
  return String(value || "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/(```)[\s\S]*?\1/g, "Un passage de code est affiché dans le chat.")
    .replace(/\$\$([\s\S]*?)\$\$/g, "$1")
    .replace(/\$([^$]+)\$/g, "$1")
    .replace(/[#>*_`~]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function splitSpeech(text, limit = 210) {
  const sentences = String(text || "").match(/[^.!?]+[.!?]?/g) || [text];
  const chunks = [];
  let current = "";
  for (const sentence of sentences) {
    const words = sentence.trim().split(/\s+/);
    for (const word of words) {
      if (!word) continue;
      if ((current + " " + word).trim().length > limit && current) {
        chunks.push(current.trim());
        current = word;
      } else {
        current = (current + " " + word).trim();
      }
    }
    if (/[.!?]$/.test(sentence.trim()) && current) {
      chunks.push(current.trim());
      current = "";
    }
  }
  if (current) chunks.push(current.trim());
  return chunks.filter(Boolean);
}

function languageFor(text) {
  const sample = String(text || "").toLowerCase();
  if (/[¿¡ñáéíóú]/.test(sample) || /\b(el|la|los|las|que|para|porque|entonces|también)\b/.test(sample)) return "es";
  if (/\b(the|and|what|which|because|therefore|you|your|this)\b/.test(sample)) return "en";
  return "fr";
}

function Palette({ label, values, selected, onSelect }) {
  return (
    <fieldset className="nova-avatar-fieldset">
      <legend>{label}</legend>
      <div className="nova-avatar-swatches">
        {values.map((color) => (
          <button
            key={color}
            type="button"
            className={`nova-avatar-swatch ${selected === color ? "is-selected" : ""}`}
            style={{ "--swatch": color }}
            onClick={() => onSelect(color)}
            aria-label={`Choisir ${label.toLowerCase()} ${color}`}
            aria-pressed={selected === color}
          />
        ))}
        <label className="nova-avatar-custom-color" title={`Choisir une couleur personnalisée pour ${label.toLowerCase()}`}>
          <span>+</span>
          <input type="color" value={selected} onChange={(event) => onSelect(event.target.value)} aria-label={`Couleur personnalisée : ${label.toLowerCase()}`} />
        </label>
      </div>
    </fieldset>
  );
}

export default function TutorAvatar({
  text = "",
  question = "",
  isLatest = false,
  streaming = false,
  userKey = "guest",
  email = "",
  demoSessionId = "",
  apiUrl = "",
}) {
  const storageKey = STORAGE_PREFIX + (userKey || "guest");
  const [preferences, setPreferences] = useState(() => readPreferences(storageKey));
  const [customizing, setCustomizing] = useState(false);
  const [voices, setVoices] = useState([]);
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState(false);
  const [explanation, setExplanation] = useState("");
  const [explanationLoading, setExplanationLoading] = useState(false);
  const [explanationSource, setExplanationSource] = useState("generated");
  const speechQueue = useRef([]);
  const requestKey = useMemo(() => `${userKey}|${question}|${text}`, [userKey, question, text]);
  const narration = useMemo(() => cleanForSpeech(explanation || text), [explanation, text]);

  const update = useCallback((patch) => {
    const next = { ...preferences, ...patch };
    setPreferences(next);
    savePreferences(next, storageKey);
  }, [preferences, storageKey]);

  const stop = useCallback(() => {
    speechQueue.current = [];
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, []);

  const speakNext = useCallback(() => {
    const nextText = speechQueue.current.shift();
    if (!nextText || !supported) {
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(nextText);
    const lang = languageFor(narration);
    const preferred = voices.find((voice) => voice.name === preferences.voice);
    const languageVoice = voices.find((voice) => voice.lang?.toLowerCase().startsWith(lang));
    if (preferred) utterance.voice = preferred;
    else if (languageVoice) utterance.voice = languageVoice;
    utterance.lang = preferred?.lang || languageVoice?.lang || (lang === "es" ? "es-ES" : lang === "en" ? "en-US" : "fr-FR");
    utterance.rate = Number(preferences.rate) || 1;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => {
      speakNext();
    };
    utterance.onerror = (event) => {
      if (event.error !== "canceled" && event.error !== "interrupted") {
        speechQueue.current = [];
      }
      setSpeaking(false);
    };
    window.speechSynthesis.speak(utterance);
  }, [supported, narration, voices, preferences.voice, preferences.rate]);

  const speak = useCallback(() => {
    if (!supported || !narration) return;
    window.speechSynthesis.cancel();
    speechQueue.current = splitSpeech(narration);
    setSpeaking(true);
    speakNext();
  }, [supported, narration, speakNext]);

  const previewVoice = useCallback(() => {
    if (!supported) return;
    stop();
    const sample = new SpeechSynthesisUtterance("Bonjour, je suis Nova. Voici un aperçu de ma voix.");
    const preferred = voices.find((voice) => voice.name === preferences.voice);
    const frenchVoice = voices.find((voice) => voice.lang?.toLowerCase().startsWith("fr"));
    if (preferred) sample.voice = preferred;
    else if (frenchVoice) sample.voice = frenchVoice;
    sample.lang = preferred?.lang || frenchVoice?.lang || "fr-FR";
    sample.rate = Number(preferences.rate) || 1;
    sample.onstart = () => setSpeaking(true);
    sample.onend = () => setSpeaking(false);
    sample.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(sample);
  }, [supported, stop, voices, preferences.voice, preferences.rate]);

  useEffect(() => {
    setPreferences(readPreferences(storageKey));
  }, [storageKey]);

  useEffect(() => {
    const sync = (event) => {
      if (event.detail?.key && event.detail.key !== storageKey) return;
      setPreferences(event.detail?.preferences || readPreferences(storageKey));
    };
    const syncStorage = (event) => {
      if (!event.key || event.key === storageKey) setPreferences(readPreferences(storageKey));
    };
    window.addEventListener("nova-avatar-preferences-changed", sync);
    window.addEventListener("storage", syncStorage);
    return () => {
      window.removeEventListener("nova-avatar-preferences-changed", sync);
      window.removeEventListener("storage", syncStorage);
    };
  }, [storageKey]);

  useEffect(() => {
    const available = typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      "SpeechSynthesisUtterance" in window;
    setSupported(available);
    if (!available) return undefined;
    const updateVoices = () => setVoices(window.speechSynthesis.getVoices());
    updateVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", updateVoices);
    return () => window.speechSynthesis.removeEventListener?.("voiceschanged", updateVoices);
  }, []);

  useEffect(() => {
    if (!isLatest || streaming || !text || (!email && !demoSessionId) || !apiUrl) {
      setExplanation("");
      setExplanationSource("answer");
      return undefined;
    }
    const controller = new AbortController();
    let active = true;
    setExplanationLoading(true);
    setExplanation("");
    setExplanationSource("generated");
    const endpoint = email ? "/chat/explain" : "/demo/chat/explain";
    const requestBody = email
      ? { email, question: question || "", answer: text }
      : { session_id: demoSessionId, question: question || "", answer: text };
    fetch(`${apiUrl}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      credentials: "include",
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Explanation unavailable: HTTP ${response.status}`);
        return response.json();
      })
      .then((data) => {
        if (!active) return;
        const script = String(data?.explanation || "").trim();
        if (!script) throw new Error("Nova returned an empty spoken explanation.");
        setExplanation(script);
        setExplanationSource("generated");
      })
      .catch((error) => {
        if (!active || error.name === "AbortError") return;
        setExplanation(text);
        setExplanationSource("answer");
      })
      .finally(() => {
        if (active) setExplanationLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [requestKey, isLatest, streaming, email, demoSessionId, apiUrl, text, question]);

  useEffect(() => {
    const explanationReady = email || demoSessionId ? Boolean(explanation) : Boolean(text);
    if (!preferences.autoSpeak || !isLatest || streaming || explanationLoading || !explanationReady || !narration || !supported) return undefined;
    const timer = window.setTimeout(() => speak(), 350);
    return () => window.clearTimeout(timer);
  }, [preferences.autoSpeak, isLatest, streaming, explanationLoading, explanation, email, demoSessionId, text, narration, supported, speak]);

  useEffect(() => () => {
    speechQueue.current = [];
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  return (
    <section className="nova-tutor-avatar" aria-label="Avatar et explication orale de Nova">
      <div className="nova-tutor-avatar__main">
        <div className={`nova-tutor-avatar__portrait ${speaking ? "is-speaking" : ""}`}>
          <NovaAvatarStage preferences={preferences} size={88} state={speaking ? "speaking" : explanationLoading ? "thinking" : "idle"} />
          <span className={`nova-tutor-avatar__presence ${speaking ? "is-speaking" : ""}`} />
        </div>
        <div className="nova-tutor-avatar__content">
          <div className="nova-tutor-avatar__eyebrow"><Sparkles size={12} /> NOVA TUTOR</div>
          <div className="nova-tutor-avatar__title">Je t'explique la réponse</div>
          <p className="nova-tutor-avatar__status" aria-live="polite">
            {explanationLoading ? "Je prépare une explication claire…" : speaking ? "Nova est en train de parler" : supported ? "Ton tuteur est prêt à expliquer" : "La lecture vocale n'est pas disponible ici"}
            {speaking && <span className="nova-tutor-avatar__wave" aria-hidden="true"><i /><i /><i /><i /></span>}
          </p>
        </div>
        <div className="nova-tutor-avatar__actions">
          <button
            type="button"
            className="nova-tutor-avatar__listen"
            onClick={speaking ? stop : speak}
            disabled={!supported || !narration || explanationLoading || streaming}
          >
            {speaking ? <Pause size={15} /> : <Play size={15} />}
            {speaking ? "Arrêter" : "Écouter"}
          </button>
          <button
            type="button"
            className="nova-tutor-avatar__customize"
            onClick={() => setCustomizing((value) => !value)}
            aria-label="Personnaliser mon avatar Nova"
            aria-expanded={customizing}
          >
            {customizing ? <X size={16} /> : <Settings2 size={16} />}
          </button>
        </div>
      </div>

      {explanation && isLatest && (
        <p className="nova-tutor-avatar__script">
          {explanation}
          {explanationSource === "answer" && <span className="nova-tutor-avatar__fallback"> Lecture de la réponse affichée.</span>}
        </p>
      )}

      {customizing && (
        <div className="nova-avatar-editor">
          <div className="nova-avatar-editor__header">
            <div>
              <strong>Crée ton avatar</strong>
              <p>Personnalise l'apparence de ton tuteur Nova.</p>
            </div>
            <button type="button" onClick={() => setCustomizing(false)} aria-label="Fermer la personnalisation"><X size={16} /></button>
          </div>

          <fieldset className="nova-avatar-fieldset">
            <legend>Style du personnage</legend>
            <div className="nova-avatar-choice-row">
              {[
                ["human", "Humain"],
                ["robot", "Robot"],
                ["fox", "Renard"],
              ].map(([value, label]) => (
                <button key={value} type="button" className={preferences.style === value ? "is-selected" : ""} onClick={() => update({ style: value })} aria-pressed={preferences.style === value}>{label}</button>
              ))}
            </div>
          </fieldset>

          {preferences.style === "human" && (
            <>
              <Palette label="Teint" values={PALETTES.skin} selected={preferences.skin} onSelect={(skin) => update({ skin })} />
              <Palette label="Cheveux" values={PALETTES.hair} selected={preferences.hair} onSelect={(hair) => update({ hair })} />
              <fieldset className="nova-avatar-fieldset">
                <legend>Coiffure</legend>
                <div className="nova-avatar-choice-row">
                  {[
                    ["short", "Courte"],
                    ["long", "Longue"],
                    ["curly", "Bouclée"],
                  ].map(([value, label]) => (
                    <button key={value} type="button" className={preferences.hairStyle === value ? "is-selected" : ""} onClick={() => update({ hairStyle: value })} aria-pressed={preferences.hairStyle === value}>{label}</button>
                  ))}
                </div>
              </fieldset>
              <label className="nova-avatar-toggle">
                <span><Glasses size={15} /> Lunettes</span>
                <input type="checkbox" checked={preferences.glasses} onChange={(event) => update({ glasses: event.target.checked })} />
              </label>
              <fieldset className="nova-avatar-fieldset">
                <legend>Accessoire</legend>
                <div className="nova-avatar-choice-row">
                  <button type="button" className={preferences.accessory === "none" ? "is-selected" : ""} onClick={() => update({ accessory: "none" })}>Aucun</button>
                  <button type="button" className={preferences.accessory === "headphones" ? "is-selected" : ""} onClick={() => update({ accessory: "headphones" })}>Casque</button>
                </div>
              </fieldset>
            </>
          )}

          <Palette label="Vêtement" values={PALETTES.outfit} selected={preferences.outfit} onSelect={(outfit) => update({ outfit })} />
          <Palette label="Couleur principale" values={PALETTES.accent} selected={preferences.accent} onSelect={(accent) => update({ accent, background: accent + "20" })} />

          <label className="nova-avatar-toggle">
            <span><Volume2 size={15} /> Parler automatiquement après chaque réponse</span>
            <input type="checkbox" checked={preferences.autoSpeak} onChange={(event) => update({ autoSpeak: event.target.checked })} />
          </label>

          <label className="nova-avatar-toggle">
            <span><Sparkles size={15} /> Effets 3D interactifs</span>
            <input type="checkbox" checked={preferences.depthEnabled !== false} onChange={(event) => update({ depthEnabled: event.target.checked })} />
          </label>
          <label className="nova-avatar-fieldset nova-avatar-voice">
            <span className="nova-avatar-rate"><span>Profondeur 3D</span><strong>{Math.round((Number(preferences.depth) || 1) * 100)}%</strong></span>
            <input type="range" min="0" max="1.5" step="0.1" value={preferences.depth ?? 1} disabled={preferences.depthEnabled === false} onChange={(event) => update({ depth: Number(event.target.value) })} />
            <span className="nova-avatar-editor__note">La profondeur réagit doucement aux mouvements de la souris. Désactive-la pour une interface plus statique.</span>
          </label>
          <label className="nova-avatar-fieldset nova-avatar-voice">
            <span>Voix</span>
            <select value={preferences.voice} onChange={(event) => update({ voice: event.target.value })}>
              <option value="">Choisir automatiquement selon la langue</option>
              {voices.map((voice) => <option key={voice.name + voice.lang} value={voice.name}>{voice.name} · {voice.lang}</option>)}
            </select>
            <button type="button" className="nova-avatar-voice-preview" onClick={previewVoice} disabled={!supported}>
              <Play size={13} /> Tester cette voix
            </button>
          </label>
          <label className="nova-avatar-fieldset nova-avatar-voice">
            <span className="nova-avatar-rate"><span>Vitesse de parole</span><strong>{Number(preferences.rate).toFixed(1)}×</strong></span>
            <input type="range" min="0.8" max="1.2" step="0.1" value={preferences.rate} onChange={(event) => update({ rate: Number(event.target.value) })} />
          </label>
          <p className="nova-avatar-editor__note">Tes choix sont enregistrés pour ce compte sur cet appareil.</p>
        </div>
      )}
    </section>
  );
}
