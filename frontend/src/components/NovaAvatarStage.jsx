import { useState } from "react";
import AvatarIllustration from "./AvatarIllustration";
import "./nova-avatar-stage.css";

const STATE_LABELS = {
  idle: "Nova est prête à t'aider",
  thinking: "Nova réfléchit à ta question",
  listening: "Nova écoute",
  speaking: "Nova explique sa réponse",
  success: "Nova a terminé sa réponse",
  error: "Nova a rencontré une erreur",
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export default function NovaAvatarStage({
  preferences = {},
  size = 88,
  state = "idle",
  className = "",
}) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const safeState = Object.prototype.hasOwnProperty.call(STATE_LABELS, state)
    ? state
    : "idle";
  const accent = preferences.accent || "#38BDF8";
  const rawDepth = Number(preferences.depth ?? 1);
  const depth = preferences.depthEnabled === false
    ? 0
    : clamp(Number.isFinite(rawDepth) ? rawDepth : 1, 0, 1.5);

  const handlePointerMove = (event) => {
    if (event.pointerType !== "mouse" || depth === 0 || document.documentElement.classList.contains("nova-reduce-motion") || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
    const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
    setTilt({ x: clamp(x, -1, 1), y: clamp(y, -1, 1) });
  };

  const resetTilt = () => setTilt({ x: 0, y: 0 });

  return (
    <div
      className={("nova-avatar-stage " + className).trim()}
      data-state={safeState}
      data-depth={depth === 0 ? "off" : "on"}
      style={{
        "--nova-avatar-size": size + "px",
        "--nova-avatar-accent": accent,
        "--nova-avatar-depth": depth,
        "--nova-avatar-tilt-x": (-tilt.y * 10 * depth).toFixed(2) + "deg",
        "--nova-avatar-tilt-y": (tilt.x * 13 * depth).toFixed(2) + "deg",
      }}
      role="img"
      aria-label={STATE_LABELS[safeState]}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      onPointerCancel={resetTilt}
    >
      <div className="nova-avatar-stage__scene" aria-hidden="true">
        <span className="nova-avatar-stage__ambient" />
        <span className="nova-avatar-stage__halo" />
        <span className="nova-avatar-stage__orbit nova-avatar-stage__orbit--outer" />
        <span className="nova-avatar-stage__orbit nova-avatar-stage__orbit--inner" />
        <span className="nova-avatar-stage__orbit nova-avatar-stage__orbit--dashed" />
        <span className="nova-avatar-stage__orbit-dot nova-avatar-stage__orbit-dot--one" />
        <span className="nova-avatar-stage__orbit-dot nova-avatar-stage__orbit-dot--two" />
        <span className="nova-avatar-stage__spark nova-avatar-stage__spark--one" />
        <span className="nova-avatar-stage__spark nova-avatar-stage__spark--two" />
        <div className="nova-avatar-stage__core">
          <span className="nova-avatar-stage__rim" />
          <AvatarIllustration
            preferences={preferences}
            speaking={safeState === "speaking"}
            state={safeState}
            size={Math.round(size * 0.82)}
          />
          <span className="nova-avatar-stage__glint" />
        </div>
        <span className="nova-avatar-stage__status" />
      </div>
    </div>
  );
}
