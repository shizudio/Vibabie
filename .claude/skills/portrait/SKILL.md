---
name: portrait
description: Change the profile picture on the About landing and keep the previous one in the archive. Use when Shina sends a new portrait, profile picture, or landing image, or asks about the archive visitors see when they click the picture.
---

# Portrait

```bash
node add-portrait.js <image-or-url> --alt "What is in the picture"
node add-portrait.js <image-or-url> --alt "..." --video <clip>
node add-portrait.js --attach-video <clip-or-url>
```

A URL works when a pasted image has no path. The script refuses a missing alt. It prepends the archive and does not copy the previous hover clip.

Ask before deleting an archive entry. Removing one is a hand edit of `public/portrait-manifest.json` and the files in `public/About/portraits/`, and the script will not rebuild that history.
