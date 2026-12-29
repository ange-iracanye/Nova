import { useId } from "react";

const HAIR_SHAPES = {
  short: "M28 66 C25 30 48 13 80 13 C113 13 136 34 132 72 L121 61 C112 51 108 43 106 34 C87 49 62 49 42 39 C40 51 35 60 28 66Z",
  long: "M25 72 C19 31 48 10 80 10 C116 10 140 37 134 77 L131 133 C125 142 114 142 109 132 L111 76 C102 57 94 48 82 43 C66 51 51 49 39 42 C38 55 35 65 29 78 L29 131 C23 141 12 140 9 131 L13 79Z",
  curly: "M27 67 C12 55 21 32 37 29 C36 9 61 8 70 21 C83 4 106 14 106 26 C127 22 141 44 131 61 C141 75 129 88 117 86 L111 63 C101 50 91 45 80 43 C64 49 50 48 39 41 C35 53 33 63 29 75Z",
};

export default function AvatarIllustration({ preferences, speaking = false, state = "idle", size = 88 }) {
  const id = useId().replace(/:/g, "");
  const style = preferences.style || "human";
  const skin = preferences.skin || "#D99A75";
  const hair = preferences.hair || "#26354D";
  const outfit = preferences.outfit || "#3978C8";
  const accent = preferences.accent || "#38BDF8";
  const hairShape = HAIR_SHAPES[preferences.hairStyle] || HAIR_SHAPES.short;
  const glasses = preferences.glasses;

  return (
    <svg
      className={`nova-avatar-art ${speaking ? "is-speaking" : ""}`}
      data-state={state}
      width={size}
      height={size}
      viewBox="0 0 160 160"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`avatar-bg-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity=".95" />
          <stop offset="100%" stopColor={preferences.background || "#14243B"} />
        </linearGradient>
        <linearGradient id={`avatar-shirt-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={accent} />
          <stop offset="100%" stopColor={outfit} />
        </linearGradient>
        <radialGradient id={`avatar-glow-${id}`} cx="50%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity=".32" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <filter id={`avatar-shadow-${id}`} x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#020617" floodOpacity=".35" />
        </filter>
      </defs>

      <circle cx="80" cy="80" r="77" fill={`url(#avatar-bg-${id})`} />
      <circle cx="80" cy="80" r="77" fill={`url(#avatar-glow-${id})`} />
      <circle cx="80" cy="80" r="75.5" fill="none" stroke="#FFFFFF" strokeOpacity=".22" strokeWidth="1.5" />

      <g className="nova-avatar-float" filter={`url(#avatar-shadow-${id})`}>
        {style === "robot" ? (
          <>
            <path d="M80 17V8" stroke={accent} strokeWidth="5" strokeLinecap="round" />
            <circle cx="80" cy="8" r="6" fill="#F8FAFC" stroke={accent} strokeWidth="3" />
            <path d="M43 56 Q43 37 62 37 H98 Q117 37 117 56 V104 Q117 122 99 122 H61 Q43 122 43 104Z" fill="#DCE8F2" stroke="#91A7BD" strokeWidth="3" />
            <path d="M51 58 Q51 47 64 47 H96 Q109 47 109 58 V96 Q109 108 96 108 H64 Q51 108 51 96Z" fill="#17283D" />
            <ellipse cx="66" cy="75" rx="5" ry={speaking ? 8 : 5} fill={accent} className="nova-avatar-eye" />
            <ellipse cx="94" cy="75" rx="5" ry={speaking ? 8 : 5} fill={accent} className="nova-avatar-eye" />
            <rect x="69" y="91" width="22" height={speaking ? 8 : 4} rx="3" fill="#7DE8FF" className="nova-avatar-mouth" />
            <path d="M61 122 V130 M99 122 V130" stroke="#C9D7E5" strokeWidth="9" strokeLinecap="round" />
            <path d="M37 151 Q42 128 67 126 H93 Q118 128 123 151Z" fill={`url(#avatar-shirt-${id})`} />
          </>
        ) : style === "fox" ? (
          <>
            <path d="M43 57 L32 20 Q55 22 69 44 Q80 39 91 44 Q106 22 128 20 L117 61 Q132 83 119 111 Q108 135 80 135 Q52 135 41 111 Q28 83 43 57Z" fill={hair} />
            <path d="M45 52 L38 29 Q54 34 67 50Z M115 52 L122 29 Q106 34 93 50Z" fill="#F7B7A1" />
            <path d="M47 66 Q48 48 80 48 Q112 48 113 66 L107 104 Q100 126 80 126 Q60 126 53 104Z" fill={skin} />
            <ellipse className="nova-avatar-eye" cx="66" cy="83" rx="4" ry="5" fill="#172033" />
            <ellipse className="nova-avatar-eye" cx="94" cy="83" rx="4" ry="5" fill="#172033" />
            <path className="nova-avatar-mouth" d="M73 98 Q80 104 87 98" fill="none" stroke="#9D4F52" strokeWidth="3" strokeLinecap="round" />
            <path d="M72 105 Q80 111 88 105" fill="#F5E9D7" />
            <path d="M38 151 Q42 128 67 126 H93 Q118 128 122 151Z" fill={`url(#avatar-shirt-${id})`} />
          </>
        ) : (
          <>
            <path d="M54 112 H106 V134 H54Z" fill={skin} />
            <path d="M23 157 Q28 124 59 119 L80 131 L101 119 Q132 124 137 157Z" fill={`url(#avatar-shirt-${id})`} />
            <path d="M67 130 L80 145 L93 130" fill="none" stroke="#FFFFFF" strokeOpacity=".38" strokeWidth="3" />
            <ellipse cx="80" cy="74" rx="45" ry="51" fill={skin} />
            <path d={hairShape} fill={hair} />
            <path d="M35 69 Q29 97 41 111" fill="none" stroke={skin} strokeWidth="8" strokeLinecap="round" />
            <path d="M125 69 Q131 97 119 111" fill="none" stroke={skin} strokeWidth="8" strokeLinecap="round" />
            <path d="M57 77 Q64 72 71 77" fill="none" stroke="#3B2A2A" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M89 77 Q96 72 103 77" fill="none" stroke="#3B2A2A" strokeWidth="2.8" strokeLinecap="round" />
            <ellipse className="nova-avatar-eye nova-avatar-blink" cx="64" cy="86" rx="3.5" ry="4.5" fill="#182438" />
            <ellipse className="nova-avatar-blink" cx="96" cy="86" rx="3.5" ry="4.5" fill="#182438" />
            <path d="M78 88 Q74 98 80 99" fill="none" stroke="#A96D5C" strokeWidth="2" strokeLinecap="round" />
            {speaking ? (
              <ellipse cx="80" cy="108" rx="7" ry="9" fill="#6F3440" className="nova-avatar-mouth" />
            ) : (
              <path d="M72 107 Q80 113 88 107" fill="none" stroke="#8F4F4A" strokeWidth="2.8" strokeLinecap="round" />
            )}
            {glasses && (
              <g fill="none" stroke="#26354D" strokeWidth="3">
                <rect x="49" y="77" width="29" height="22" rx="9" />
                <rect x="82" y="77" width="29" height="22" rx="9" />
                <path d="M78 86 H82 M49 84 L42 81 M111 84 L118 81" />
              </g>
            )}
            {preferences.accessory === "headphones" && (
              <g fill="none" stroke="#E2E8F0" strokeWidth="5">
                <path d="M35 76 V64 Q35 29 80 29 Q125 29 125 64 V76" />
                <rect x="28" y="69" width="13" height="28" rx="6" fill={accent} stroke="none" />
                <rect x="119" y="69" width="13" height="28" rx="6" fill={accent} stroke="none" />
              </g>
            )}
          </>
        )}
      </g>
      <circle cx="130" cy="35" r="5" fill="#FFFFFF" fillOpacity=".75" />
      <circle cx="130" cy="35" r="2" fill={accent} />
    </svg>
  );
}
