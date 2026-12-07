---
name: field-note
description: Turn a link into a Field Note on shizudio.me. Use when Shina drops a URL or says "field note this", "add this to field notes", or "new field note". Scaffold with field-note-new.js, then interview her. Do not write the prose sections.
---

# Field Note

Do the extraction, never the thinking. Run:

```bash
node field-note-new.js --url <projectUrl> \
  --title "..." --creator "..." --creator-url "..." \
  --stack "..." --hook "One line on what it does." \
  --thumb <screenshot> --thumb-alt "..."
```

The script leaves `special`, `trick`, `alive`, and `steal` empty and prints the four questions. Ask all four in one message. Put her words back with `--fill`. Do not polish them. `what` you may draft from the page; show that draft in the same message. `stack` you fill yourself.

Use the page before you scaffold. The thumbnail is a screenshot of the public page in a state that shows the work. Their files stay theirs. `--thumb` is that screenshot.
