---
name: orchestrate
description: How Shina delegates work between sessions. Use when dispatching subagents, splitting a task, or choosing what the main session should read.
---

# Orchestration

The main session is the orchestrator. Its window is the expensive one.

Do not paste logs or multi-file reads into it. A scout returns a conclusion and pointers (path, line, count, exit code), not file bodies. Read a file in the main session only to edit it or to quote it.

Delegate when the work spans two or more files, is mechanical, or needs reads not already in the window. Do it in the main session when the edit is smaller than the brief, when the files are docs and scripts and skills, or when you are patching a near-miss.

One deliverable per brief. The brief has the root cause, the change, the verification commands, and these guards: do not push to a production branch; stage paths by name, never `git add -A`; do not spawn further subagents. The report is the outcome, the evidence, and what was not verified. Cap it near 300 words.

Scouts on a fast model. Implementation on the session model. A stronger model only when the brief says so.

Do not treat a subagent's own report as proof. Re-run the test or grep the expected token. Do not re-read the whole diff. Two agents must not own the same file.

One briefed agent plus a separate check is the default. Add more agents only when they differ in context, model, or role. Readers do not edit. Writers do not share one tree. A check is not independent if it shares the worker's context.
