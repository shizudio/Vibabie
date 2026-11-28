/**
 * Single source of truth for motion. `rootCssVars()` mirrors these into CSS custom properties
 * (injected in layout.tsx), so stylesheets use var(--dur-*) / var(--ease-*) and never hard-code timing.
 *
 * Vocabulary
 *   heading   rise 10px, 560ms     – editorial headlines
 *   copy      opacity, 300ms       – supporting text
 *   media     settle, 900ms        – product imagery
 *   data      emphasis, 240ms      – numbers and signals
 *   control   feedback, 150ms      – hover / press / focus
 */
export const motion = {
  ease: {
    out: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
    inOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
  },
  heading: { ms: 560, rise: 10 },
  copy: { ms: 300 },
  media: { ms: 900, scale: 1.025 },
  data: { ms: 240 },
  control: { ms: 150 },
  /** Per-index delay inside one reveal group. Kept small: it is not applied section-wide. */
  stagger: 60,
} as const;

/** Per-scene choreography. Tune here; nothing else needs to change. */
export const scenes = {
  hero: {
    /** The whole entrance resolves in about one second. */
    visualMs: 900,
    wordmarkMs: 600,
    promiseDelayMs: 120,
    promiseMs: 560,
    actionDelayMs: 380,
    actionMs: 300,
  },
  sensing: {
    /** Scroll distance per stage (in vh) while pinned. 4 transitions → 100vh + 4 × stageVh. */
    stageVh: 34,
    /** Hysteresis on the progress → stage mapping, as a fraction of one stage. */
    hysteresis: 0.06,
    /** One cause-and-effect run. Offsets are from the moment the stage changes. */
    timeline: {
      inputMs: 140, // 1. the changed input is emphasised
      signalInMs: 220, // 2. amber signal runs input → hub
      ackAtMs: 220, // 3. hub acknowledges…
      ackMs: 160,
      signalOutAtMs: 320, //    …and the signal continues hub → output
      signalOutMs: 200,
      outputAtMs: 460, // 4. output parameter updates (kept short so numbers follow the scroll closely)
      outputMs: 220, // 5. settle
    },
    /** Pinning needs room: wide enough for three columns and tall enough for the whole stage. */
    pinQuery: '(min-width: 921px) and (min-height: 640px)',
  },
  ux: {
    /** Scroll distance per step (vh) while pinned: 5 steps → 100vh + 5 × stageVh. */
    stageVh: 36,
    hysteresis: 0.06,
    pinQuery: '(min-width: 921px) and (min-height: 640px)',
  },
  sharedHead: {
    /** Scroll distance per valve position (vh) while pinned: 4 steps → 100vh + 4 × stageVh. */
    stageVh: 40,
    hysteresis: 0.06,
    /** Heading, diagram and the four step cards must fit one viewport. */
    pinQuery: '(min-width: 921px) and (min-height: 760px)',
  },
  feedback: {
    /** Scroll distance per stage (vh) while pinned: 4 stages → 100vh + 4 × stageVh. */
    stageVh: 38,
    hysteresis: 0.06,
    /** Phones and desktops both pin. A viewport shorter than this cannot hold the stage, so the tabs remain. */
    pinQuery: '(min-height: 640px)',
    /** Within the first stage the brew bar runs 0 → brewSeconds over this part of the section's scroll. */
    brewUntil: 0.24,
    brewSeconds: 28,
    /** Interaction-strip glow per stage (amber alpha). */
    glow: [0.35, 0.12, 0.12, 0.25],
  },
  brewing: {
    /** Scroll distance per step (vh) while pinned: 3 steps → 100vh + 3 × stageVh. */
    stageVh: 38,
    hysteresis: 0.06,
    /** Phones and desktops both pin. Width is not a gate: a narrow screen stacks the still and the three steps. */
    pinQuery: '(min-height: 640px)',
  },
  video: {
    openMs: 560,
    closeMs: 400,
    reducedFadeMs: 150,
    /** Defensive: if an animation never reports completion, state moves on after this long. */
    fallbackSlackMs: 120,
  },
  journey: {
    /** Total pinned height is 100vh + scrollVh. */
    scrollVh: 170,
    /** Caption boundary hysteresis, in frames. */
    hysteresisFrames: 2,
    captionMs: 300,
    pinQuery: '(min-height: 520px)',
    frames: {
      concurrency: 6,
      /** Keep the whole sequence once the scene is near (compressed images; the browser manages decoded memory),
          so fast scrubbing never lands on a missing frame. Nearest frames still load first. */
      keep: 120,
      /** Start loading when the scene is within this many viewport heights. */
      prefetchViewports: 1,
    },
    /** Frames shown as static stages when motion is reduced or the viewport is too short. */
    staticFrames: [1, 40, 75, 95, 120],
  },
} as const;

export const rootCssVars = () =>
  `:root{` +
  `--ease-out:${motion.ease.out};--ease-in-out:${motion.ease.inOut};--ease:${motion.ease.out};` +
  `--dur-heading:${motion.heading.ms}ms;--rise-heading:${motion.heading.rise}px;` +
  `--dur-copy:${motion.copy.ms}ms;--dur-media:${motion.media.ms}ms;--media-scale:${motion.media.scale};` +
  `--dur-data:${motion.data.ms}ms;--dur-control:${motion.control.ms}ms;--stagger:${motion.stagger}ms;` +
  `--hero-visual:${scenes.hero.visualMs}ms;--hero-wordmark:${scenes.hero.wordmarkMs}ms;` +
  `--hero-promise-delay:${scenes.hero.promiseDelayMs}ms;--hero-promise:${scenes.hero.promiseMs}ms;` +
  `--hero-action-delay:${scenes.hero.actionDelayMs}ms;--hero-action:${scenes.hero.actionMs}ms;` +
  `--sense-input:${scenes.sensing.timeline.inputMs}ms;--sense-signal-in:${scenes.sensing.timeline.signalInMs}ms;` +
  `--sense-ack-at:${scenes.sensing.timeline.ackAtMs}ms;--sense-ack:${scenes.sensing.timeline.ackMs}ms;` +
  `--sense-signal-out-at:${scenes.sensing.timeline.signalOutAtMs}ms;--sense-signal-out:${scenes.sensing.timeline.signalOutMs}ms;` +
  `--sense-output-at:${scenes.sensing.timeline.outputAtMs}ms;--sense-output:${scenes.sensing.timeline.outputMs}ms;` +
  `--journey-caption:${scenes.journey.captionMs}ms;` +
  `}`;
