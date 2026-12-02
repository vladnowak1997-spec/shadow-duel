# SHADOW DUEL 5.0

This release replaces the static SVG fighter portraits in the lobby with a live WebGL roster preview and adds immediate equipment preview in the fighter workshop.

## Changes
- Three individual 3D fighter previews in the lobby.
- One shared WebGL stage switches between the roster gallery and the combat arena.
- The selected loadout updates the preview in real time.
- Updated character silhouettes, armor and cloth geometry, and lobby styling.
- Keeps the existing online room flow and combat logic.

## Verification
- Automated test suite: 35/35 passing.
- JavaScript syntax checks pass.
- Runtime archive SHA-256 is verified by the Render build bootstrap before extraction.

## Notes
Character visuals remain stylized procedural 3D models; this release does not claim photorealistic scanned assets or motion-captured animation.
