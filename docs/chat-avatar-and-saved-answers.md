# Nova chat avatar and saved answers

## Avatar stage

`NovaAvatarStage` wraps the existing customizable SVG avatar in a lightweight CSS perspective scene. It intentionally avoids a WebGL runtime so small devices can render the chat without downloading a 3D engine.

Supported states:
- `idle`: calm floating motion and occasional blink.
- `thinking`: warm status light, faster orbit and subtle forward pulse.
- `listening`: blue status light and attentive eye expression.
- `speaking`: green status light, mouth movement and moving highlight.
- `success`: completed response indicator.
- `error`: error status indicator.

The pointer tilt is limited to mouse input. Touch input does not track the finger, avoiding accidental gestures and unnecessary updates. The component respects both `prefers-reduced-motion` and the app-level `nova-reduce-motion` class.

Avatar preferences are stored under `nova_avatar_preferences:<user-key>`. The depth settings are:
- `depthEnabled`: enables or disables interactive perspective.
- `depth`: intensity from 0 to 1.5.

## Voice preview

The tutor avatar uses the browser Speech Synthesis API. The voice preview uses the selected voice and speech rate but does not call the Nova backend. Voice availability depends on the browser and operating system.

## Saved answers

`SavedAnswersMenu` stores selected assistant responses locally under `nova_saved_answers:<user-key>`. It keeps up to 40 entries and supports:
- Saving and removing an answer.
- Copying a saved answer.
- Exporting the saved collection as a Markdown file.

Saved answers remain on the current browser/device and are not synced to the server.
