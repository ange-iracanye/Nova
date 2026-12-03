# Nova customizable speaking tutor

## User experience

Each completed assistant answer includes Nova's illustrated tutor avatar. The avatar replaces the bot emoji in the message identity and appears again beside its spoken explanation.

The illustration is a lightweight inline SVG, not an external stock image. It has idle float/blink motion and a speaking state with animated mouth movement. It respects `prefers-reduced-motion`.

The avatar editor currently supports:

- Human, robot, and fox character styles.
- Six skin-tone presets plus a custom color picker.
- Multiple hair colors, three hairstyles, and custom hair colors.
- Clothing colors and custom clothing colors.
- Accent color selection.
- Optional glasses and headphones.
- Browser voice selection, speech rate, and automatic speech toggle.

Selections are stored in browser `localStorage` under a key scoped to the signed-in email. Demo sessions use a separate guest key. Preferences therefore remain isolated between accounts in the same browser profile, but are not yet synchronized between devices.

## Spoken explanations

After Nova finishes a written answer, the frontend requests a separate spoken teaching script:

- Signed-in chat: `POST /chat/explain`.
- Demo chat: `POST /demo/chat/explain`.

The backend calls Nova's already configured LLM with a focused prompt. The generated script explains the reasoning in the same language as the question and answer, rather than simply reading the written response verbatim.

The endpoint does not call `NovaCore.process`, add a synthetic conversation message, or alter the student's learning history. It accepts bounded input and treats the question and answer as untrusted reference material, not instructions.

If the explanation endpoint is unavailable, the avatar falls back to reading the visible written answer. The UI identifies that fallback. Speech uses the browser Web Speech API; available voices depend on the operating system and browser. Automatic playback can be restricted by browser autoplay policies, so manual playback remains available.

Long scripts are split into short utterances to reduce mobile browser speech cut-offs. Users can stop playback at any time.

## Current limitations

- The avatar is an animated vector illustration, not a photorealistic 3D model.
- Mouth movement is synchronized to the speaking state, not to individual phonemes.
- Avatar preferences are local to the current browser/device and are not yet part of account export, deletion, or cross-device sync.
- The browser provides speech synthesis; Nova does not yet stream a custom neural voice.
- The first version offers a defined set of character styles and appearance controls, not an unrestricted character sculpting tool.

## Chat surface styling

The message row and alignment wrapper are transparent, borderless, and shadowless. The rounded message bubble is the only painted message surface. The styles use explicit chat wrapper classes so they do not accidentally remove borders or backgrounds from nested content cards.

## Validation

Automated tests cover the spoken-explanation prompt, untrusted reference handling, input bounds, low-creativity LLM invocation, and empty model output. Frontend lint/build and the full repository CI must pass before merging.
