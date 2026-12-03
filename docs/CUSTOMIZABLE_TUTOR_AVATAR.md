# Customizable tutor avatar

## Current frontend implementation

The chat now displays a user-configurable Nova tutor avatar alongside completed assistant answers. The avatar can be configured from the chat response itself.

Available controls:

- Select one of the built-in character presets.
- Select an accent/background color.
- Choose an installed browser speech voice.
- Adjust speech rate.
- Enable or disable automatic narration of the newest completed answer.
- Play or stop narration manually.

The narration uses the browser Web Speech API (`speechSynthesis`). It reads the answer already displayed in the chat after removing common Markdown formatting and replacing fenced code blocks with a short spoken note. It does not generate a second, independently reasoned explanation. This keeps spoken content aligned with the answer the student can see.

## Preference storage

Preferences are stored in browser `localStorage`, scoped by the current Nova account identifier (or username fallback). This prevents different accounts using the same browser profile from sharing the same avatar selection.

At this stage preferences are device-local. They are not yet synchronized to the Nova backend or across devices, and they are not included in account export/deletion flows. A future backend implementation should add a validated avatar-preferences field to the authenticated user settings, enforce account ownership, and cover export/deletion behavior before enabling cross-device synchronization.

## Browser and accessibility behavior

- Speech controls are disabled when the browser does not expose the Web Speech API.
- Automatic narration is opt-in; manual playback remains available.
- Users can stop narration at any time.
- The UI uses semantic buttons, labels, and focus-visible outlines.
- Voice availability depends on the operating system and browser. The available voice list may load asynchronously.

## Follow-up roadmap

1. Persist avatar preferences through authenticated account settings and test account isolation.
2. Replace emoji presets with a richer avatar builder (face, hairstyle, clothing, accessories, and expression).
3. Add a dedicated explanation-generation step that produces a pedagogical spoken script from the written answer, without changing the displayed answer.
4. Add a licensed animated 2D/3D avatar with synchronized mouth movement and speaking/listening/idle states.
5. Add mobile Safari and Android browser testing, including autoplay permission behavior.

## Chat surface styling

The chat message wrappers are explicitly transparent. The rounded message bubble remains the only message surface; wrapper shadows, borders, backgrounds, and backdrop filters are removed to prevent stacked rectangular panels.