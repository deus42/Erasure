# Fresh HIDZU cast — 2026-10-16

Source is the transparent image-generation output `source.png`: 4 columns × 6 rows, 256 px cells. Rows 0–1 protagonist, 2–3 HIDZU security, 4–5 civilian worker; columns down-left, down-right, up-left, up-right. Two walk phases only.

Runtime packaging trims each cell to alpha >48, resizes visible bounds to 205 px high, centers horizontally, and puts the feet at y=237 in the original 256 px cell. No semantic painting or geometry replacement is performed during packaging. Runtime manifest: `src/content/characters/spriteManifest.ts` / `HIDZU_EPISODE_ACTOR_MANIFEST`.

This is a three-role encounter cast, not acceptance of the historical full Level 0 roster. Production source is kept here; published atlas/portrait are under `public/characters/hidzu-cast/`.
