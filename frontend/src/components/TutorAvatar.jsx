import { useCallback, useEffect, useMemo, useState } from "react";
import { Mic2, Pause, Play, Settings2, Volume2, X } from "lucide-react";

const STORAGE_PREFIX = "nova_avatar_preferences:";
const DEFAULTS = {
  character: "🤖",
  accent: "#22d3ee",
  background: "#102333",
  voice: "",
  rate: 1,
  autoSpeak: false,
};
const CHARACTERS = ["🤖", "🧑‍🏫", "🦊", "🐼", "🦉", "👩‍🚀", "🧑‍💻", "🐱"];
const COLORS = ["#22d3ee", "#8b5cf6", "#60a5fa", "#34d399", "#fb7185", "#f59e0b"];

function readPreferences(storageKey) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
    return { ...DEFAULTS, ...(saved && typeof saved === "object" ? saved : {}) };
  } catch {
    return DEFAULTS;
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

function spokenText(value) {
  return String(value || "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/(\`\`\`)[\s\S]*?\1/g, " Un passage de code est affiché dans le chat. ")
    .replace(/\$\$([\s\S]*?)\$\$/g, "$1")
    .replace(/\$([^$]+)\$/g, "$1")
    .replace(/[#>*_\`~]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export default function TutorAvatar({ text = "", isLatest = false, streaming = false, userKey = "guest" }) {
  const storageKey = STORAGE_PREFIX + (userKey || "guest");
  const [preferences, setPreferences] = useState(() => readPreferences(storageKey));
  const [customizing, setCustomizing] = useState(false);
  const [voices, setVoices] = useState([]);
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState(false);
  const narration = useMemo(() => spokenText(text), [text]);

  const speak = useCallback(() => {
    if (!supported || !narration) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(narration);
    const selected = voices.find((voice) => voice.name === preferences.voice);
    if (selected) utterance.voice = selected;
    utterance.rate = Number(preferences.rate) || 1;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }, [supported, narration, voices, preferences.voice, preferences.rate]);

  useEffect(() => {
    const sync = (event) => {
      if (event.detail?.key && event.detail.key !== storageKey) return;
      setPreferences(event.detail?.preferences || readPreferences(storageKey));
    };
    window.addEventListener("nova-avatar-preferences-changed", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("nova-avatar-preferences-changed", sync);
      window.removeEventListener("storage", sync);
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
    if (!preferences.autoSpeak || !isLatest || streaming || !narration || !supported) return undefined;
    const timer = window.setTimeout(speak, 250);
    return () => window.clearTimeout(timer);
  }, [preferences.autoSpeak, isLatest, streaming, narration, supported, speak]);

  useEffect(() => () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  function update(patch) {
    const next = { ...preferences, ...patch };
    setPreferences(next);
    savePreferences(next, storageKey);
  }

  function stop() {
    if (supported) window.speechSynthesis.cancel();
    setSpeaking(false);
  }

  return (
    <div className="nova-tutor-avatar mt-4 border-t border-white/[.06] pt-3">
      <div className="flex flex-wrap items-center gap-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-xl shadow-lg"
          style={{
            background: preferences.background,
            borderColor: preferences.accent,
            boxShadow: "0 0 22px " + preferences.accent + "22",
          }}
          role="img"
          aria-label="Avatar de Nova"
        >
          {preferences.character}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-slate-200">Nova · explication orale</div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            {speaking ? "Nova est en train d'expliquer…" : "Écoute l'explication de cette réponse"}
          </div>
        </div>
        <button
          type="button"
          onClick={speaking ? stop : speak}
          disabled={!supported || !narration || streaming}
          className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          style={{
            borderColor: preferences.accent + "55",
            color: preferences.accent,
            background: preferences.accent + "12",
          }}
        >
          {speaking ? <Pause size={14} /> : <Play size={14} />}
          {speaking ? "Arrêter" : "Écouter"}
        </button>
        <button
          type="button"
          onClick={() => setCustomizing((value) => !value)}
          className="rounded-xl border border-white/10 p-2 text-slate-400 transition hover:bg-white/[.05] hover:text-white"
          aria-label="Personnaliser l'avatar"
          aria-expanded={customizing}
        >
          {customizing ? <X size={15} /> : <Settings2 size={15} />}
        </button>
      </div>

      {!supported && (
        <p className="mt-2 text-[11px] text-amber-300">
          La synthèse vocale n'est pas prise en charge par ce navigateur.
        </p>
      )}

      {customizing && (
        <div className="mt-3 rounded-2xl border border-white/10 bg-[#0b1220] p-4">
          <div className="mb-3 text-xs font-semibold text-slate-200">Personnaliser ton avatar Nova</div>
          <div className="mb-3 flex flex-wrap gap-2">
            {CHARACTERS.map((character) => (
              <button
                key={character}
                type="button"
                onClick={() => update({ character })}
                aria-label={"Choisir l'avatar " + character}
                aria-pressed={preferences.character === character}
                className={"flex h-10 w-10 items-center justify-center rounded-xl border text-xl transition " +
                  (preferences.character === character
                    ? "border-cyan-300/70 bg-cyan-300/10"
                    : "border-white/10 bg-white/[.03] hover:bg-white/[.07]")}
              >
                {character}
              </button>
            ))}
          </div>
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Couleur de l'avatar</div>
          <div className="mb-4 flex flex-wrap gap-2">
            {COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => update({ accent: color, background: color + "20" })}
                aria-label={"Choisir la couleur " + color}
                aria-pressed={preferences.accent === color}
                className="h-7 w-7 rounded-full border-2 transition"
                style={{ background: color, borderColor: preferences.accent === color ? "#fff" : "transparent" }}
              />
            ))}
          </div>
          <label className="mb-3 flex items-center justify-between gap-3 text-xs text-slate-300">
            <span className="flex items-center gap-2"><Volume2 size={14} /> Lire automatiquement les nouvelles réponses</span>
            <input
              type="checkbox"
              checked={preferences.autoSpeak}
              onChange={(event) => update({ autoSpeak: event.target.checked })}
              className="accent-cyan-400"
            />
          </label>
          <label className="mb-3 block text-xs text-slate-300">
            <span className="mb-1.5 flex items-center gap-2"><Mic2 size={14} /> Voix</span>
            <select
              value={preferences.voice}
              onChange={(event) => update({ voice: event.target.value })}
              className="w-full rounded-lg border border-white/10 bg-[#070c15] px-3 py-2 text-xs text-slate-200"
            >
              <option value="">Voix par défaut du navigateur</option>
              {voices.map((voice) => (
                <option key={voice.name} value={voice.name}>{voice.name} · {voice.lang}</option>
              ))}
            </select>
          </label>
          <label className="block text-xs text-slate-300">
            <span className="mb-1.5 flex justify-between">
              <span>Vitesse de parole</span>
              <span>{Number(preferences.rate).toFixed(1)}×</span>
            </span>
            <input
              type="range"
              min="0.8"
              max="1.2"
              step="0.1"
              value={preferences.rate}
              onChange={(event) => update({ rate: Number(event.target.value) })}
              className="w-full accent-cyan-400"
            />
          </label>
          <p className="mt-3 text-[10px] leading-5 text-slate-500">
            Les préférences sont enregistrées sur cet appareil. La synchronisation entre appareils nécessitera de les relier au profil du compte.
          </p>
        </div>
      )}
    </div>
  );
}
