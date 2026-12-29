import AvatarIllustration from "./AvatarIllustration";
import "./nova-avatar-stage.css";

const STATE_LABELS = {
  idle: "Nova est prête à t'aider",
  thinking: "Nova réfléchit à ta question",
  speaking: "Nova explique sa réponse",
  error: "Nova a rencontré une erreur",
};

export default function NovaAvatarStage({
  preferences = {},
  size = 88,
  state = "idle",
  className = "",
}) {
  const safeState = Object.prototype.hasOwnProperty.call(STATE_LABELS, state)
    ? state
    : "idle";
  const accent = preferences.accent || "#38BDF8";

  return (
    <div
      className={("nova-avatar-stage " + className).trim()}
      data-state={safeState}
      style={{ "--nova-avatar-size": size + "px", "--nova-avatar-accent": accent }}
      role="img"
      aria-label={STATE_LABELS[safeState]}
    >
      <div className="nova-avatar-stage__scene" aria-hidden="true">
        <span className="nova-avatar-stage__halo" />
        <span className="nova-avatar-stage__orbit nova-avatar-stage__orbit--outer" />
        <span className="nova-avatar-stage__orbit nova-avatar-stage__orbit--inner" />
        <span className="nova-avatar-stage__orbit-dot" />
        <div className="nova-avatar-stage__core">
          <AvatarIllustration
            preferences={preferences}
            speaking={safeState === "speaking"}
            size={Math.round(size * 0.82)}
          />
        </div>
        <span className="nova-avatar-stage__status" />
      </div>
    </div>
  );
}
