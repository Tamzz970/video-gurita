# The octopus with three hearts (OctopusHearts)
54.2 s, 720x1280, 60 fps, English voice. Voiceover + sound effects + images were made by the user in other apps; this folder keeps them.

- `voice.mp3` voiceover (English). `script.txt` = subtitle phrases (<= 36 chars), BLANK LINE = real pause (15 groups = 15 audio segments).
- `sfx/` the 11 sound files (names as sent; note `05-blueshimmer`). `sfx-events.json` = when each plays (times taken from the real voice timing) and how loud.
  `python3 tools/mix_audio.py octopus-hearts --len 54.25` rebuilds `engine/public/octopus-hearts/mix.mp3` (voice + sfx). `video.config.json` "audio" points to that file; the GitHub workflow muxes it.
- `reference/` look references you sent (not used by the renderer). `thumbnail-A.png` = the thumbnail (941x1672, 9:16).
- Used by the renderer (in `engine/public/octopus-hearts/`): `backdrop-rays.jpg` (your glow-rays image, used as the water BACKDROP: it is a full picture, not a black-background overlay) and `bokeh-dots.jpg`
  (your bokeh image with the dots extracted onto black, blended with "screen" at 35 %). Bubbles are real 3D voxel bubbles (`Bubbles`), not the GIF.
- Code: `engine/src/videos/OctopusHearts.tsx` (timeline), `engine/src/voxel/sea.tsx` (octopus, fish, reef, cave, copper coil).
## Timeline (s)
0-4 chase | 4.6-9.3 jet escape + bubbles | 9.9-19.7 cut-away: 3 hearts, the big one stops at 14.7 | 20.3-28.3 swimming/gills | 28.8-37.9 blue blood, copper coil (31-33), tired |
38.3-43.5 slips into the crack, fish circles and leaves | 44-54.2 big heart restarts (46), crawls, all three hearts beat.
