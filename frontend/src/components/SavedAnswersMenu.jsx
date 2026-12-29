import { useEffect, useMemo, useState } from "react";
import { Bookmark, BookmarkCheck, Copy, Download, X } from "lucide-react";
import "./saved-answers.css";

function readSaved(key) {
  try {
    const value = JSON.parse(window.localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value.filter((item) => item && typeof item.text === "string") : [];
  } catch {
    return [];
  }
}

export default function SavedAnswersMenu({ text = "", question = "", userKey = "guest" }) {
  const storageKey = "nova_saved_answers:" + String(userKey || "guest").toLowerCase();
  const [saved, setSaved] = useState(() => typeof window === "undefined" ? [] : readSaved(storageKey));
  const [open, setOpen] = useState(false);
  const isSaved = useMemo(() => saved.some((item) => item.text === text), [saved, text]);

  useEffect(() => {
    setSaved(readSaved(storageKey));
  }, [storageKey]);

  useEffect(() => {
    const sync = (event) => {
      if (!event.key || event.key === storageKey) setSaved(readSaved(storageKey));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [storageKey]);

  const persist = (next) => {
    const limited = next.slice(0, 40);
    setSaved(limited);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(limited));
    } catch {
      // Storage can be full or disabled; the current UI state still remains usable.
    }
  };

  const toggleCurrent = () => {
    if (!text.trim()) return;
    if (isSaved) {
      persist(saved.filter((item) => item.text !== text));
      return;
    }
    persist([
      {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        question: String(question || "").slice(0, 180),
        text,
        savedAt: new Date().toISOString(),
      },
      ...saved,
    ]);
  };

  const copySaved = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard access may be unavailable in non-secure browser contexts.
    }
  };

  const exportSaved = () => {
    if (!saved.length) return;
    const markdown = saved.map((item) => {
      const heading = item.question || "Réponse enregistrée";
      return "## " + heading + "\n\n" + item.text;
    }).join("\n\n---\n\n");
    const blob = new Blob(["# Mes réponses Nova\n\n" + markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "nova-reponses-enregistrees.md";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <span className="nova-saved-answers-control">
      <button
        type="button"
        onClick={toggleCurrent}
        className={"nova-action " + (isSaved ? "is-saved" : "")}
        aria-pressed={isSaved}
        title={isSaved ? "Retirer des réponses enregistrées" : "Enregistrer cette réponse"}
      >
        {isSaved ? <BookmarkCheck size={13} /> : <Bookmark size={13} />}
        {isSaved ? "Saved" : "Save"}
      </button>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="nova-action nova-saved-answers-count"
        aria-expanded={open}
        aria-label={"Afficher " + saved.length + " réponses enregistrées"}
        title="Réponses enregistrées"
      >
        {saved.length}
      </button>
      {open && (
        <div className="nova-saved-answers-popover" role="dialog" aria-label="Réponses enregistrées">
          <div className="nova-saved-answers-heading">
            <div>
              <strong>Réponses enregistrées</strong>
              <small>{saved.length} élément{saved.length === 1 ? "" : "s"} sur cet appareil</small>
            </div>
            <div className="nova-saved-answers-heading-actions">
              <button type="button" onClick={exportSaved} disabled={!saved.length} aria-label="Exporter les réponses enregistrées" title="Exporter en Markdown"><Download size={14} /></button>
              <button type="button" onClick={() => setOpen(false)} aria-label="Fermer"><X size={15} /></button>
            </div>
          </div>
          {saved.length ? (
            <div className="nova-saved-answers-list">
              {saved.map((item) => (
                <article className="nova-saved-answer" key={item.id || item.text.slice(0, 32)}>
                  <strong>{item.question || item.text.slice(0, 72)}</strong>
                  <p>{item.text.slice(0, 190)}{item.text.length > 190 ? "…" : ""}</p>
                  <div>
                    <button type="button" onClick={() => copySaved(item.text)}><Copy size={12} /> Copier</button>
                    <button type="button" onClick={() => persist(saved.filter((entry) => entry.text !== item.text))}>Retirer</button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="nova-saved-answers-empty">Enregistre une réponse pour la retrouver ici.</p>
          )}
        </div>
      )}
    </span>
  );
}
