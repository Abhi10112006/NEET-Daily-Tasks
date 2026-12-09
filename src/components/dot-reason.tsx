"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, HTMLAttributes } from "react";

export type DotReasonPattern = "rings" | "fibonacci" | "grid";

export interface DotReasonProps extends Omit<HTMLAttributes<HTMLDivElement>, "color"> {
  /** How the dots are laid out on the sphere. Every turn lands the dots back on it. */
  pattern?: DotReasonPattern;
  /** Diameter of the front-most dots in px. Back dots shrink automatically. */
  dotSize?: number;
  /** Number of rows / dot density. Higher = more dots. */
  density?: number;
  /** Canvas size in px (the orb is square). */
  size?: number;
  /** Turns in each scramble. The same turns then play back in reverse to solve the orb. */
  moves?: number;
  /** Seconds for one turn. */
  duration?: number;
  /** Seconds the orb holds once scrambled, and again once solved. */
  gap?: number;
  /** Tilt toward the viewer in degrees, so the top of the orb shows. */
  tilt?: number;
  /** Dot color, any CSS color. */
  color?: string;
  /** Opacity of the dots furthest away (0–1). Front dots are always 1. */
  backOpacity?: number;
  /** Coast to a stop on the current frame. Turning it back off eases the animation back up to speed. */
  paused?: boolean;
  /** Accessible name; the wrapper is role="status". */
  label?: string;
}

type Settings = GlobeSettings & Required<Pick<DotReasonProps, "moves" | "duration" | "gap">>;

/** Every number the drawing reads, as the latest props want it. */
function targetsOf(s: Settings) {
  return { ...globeTargets(s), ...reasonMotion.targets(s) };
}

export function DotReason({
  pattern = "grid",
  dotSize = 3,
  density = 12,
  size = 160,
  moves = 4,
  duration = 0.5,
  gap = 0.4,
  tilt = 18,
  color = "#e4e4e7",
  backOpacity = 0.2,
  paused = false,
  label = "Thinking",
  ...rest
}: DotReasonProps) {
  const settings: Settings = { pattern, dotSize, density, size, moves, duration, gap, tilt, color, backOpacity, paused };
  return <LoaderCanvas settings={settings} targets={targetsOf} shape={globeShape} settle={globeSettle} scene={reasonMotion.scene} label={label} {...rest} />;
}

export default DotReason;

/**
 * Glide times are a spring's time constant, not a duration: a glide is about 90% of the way to its target
 * after twice its time, so `SETTLE` reads as a ~240ms change.
 */

/** Seconds (roughly) a changed prop takes to glide to its new value: size, spacing, timing and the like. */
const SETTLE = 0.12;

/** Color and opacity: faster, since nothing moves (~150ms). */
const FADE_SETTLE = 0.075;

/** Changing animation: one motion blending into the next (~300ms). */
const BLEND_SETTLE = 0.15;

/** Pausing: seconds (roughly) the animation takes to coast to a stop (~300ms). */
const STOP_SETTLE = 0.15;

/** Resuming: seconds (roughly) the animation takes to get back up to speed (~400ms). */
const START_SETTLE = 0.2;

/** A value that glides toward its target on a critically damped spring: no jump, no overshoot. */
type Glide = { value: number; velocity: number; target: number };

function glide(value: number): Glide {
  return { value, velocity: 0, target: value };
}

function snap(g: Glide) {
  g.value = g.target;
  g.velocity = 0;
}

/** Moves `g` toward its target. Returns false once it has arrived and is at rest. */
function stepGlide(g: Glide, dt: number, time: number) {
  if (g.value === g.target && g.velocity === 0) return false;
  const omega = 2 / time;
  const x = omega * dt;
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = g.value - g.target;
  const temp = (g.velocity + omega * change) * dt;
  g.velocity = (g.velocity - omega * temp) * decay;
  g.value = g.target + (change + temp) * decay;
  if (Math.abs(g.value - g.target) < 1e-3 && Math.abs(g.velocity) < 1e-3) snap(g);
  return true;
}

/** The glided value of every target, plus the canvas `size` and the pause `rate` (0 paused, 1 running). */
type Values<K extends string> = Record<K | "size" | "rate", number>;

/** What a scene sees each frame. `layers` holds every shape on screen; more than one while a change cross-fades. */
interface Frame<S, K extends string, L> {
  settings: S;
  v: Values<K>;
  layers: { shape: L; fade: number }[];
  size: number;
  /** The viewer asked for reduced motion: the clock holds still, so a scene that ends somewhere should jump there. */
  reduced: boolean;
}

interface Scene<S, K extends string, L> {
  /** Moves the scene's own clock on by `dt` seconds. Scale by `v.rate` so pausing coasts to a stop. */
  advance?(dt: number, frame: Frame<S, K, L>): void;
  /** Paints one frame onto a cleared canvas, already scaled to `size` px. */
  draw(ctx: CanvasRenderingContext2D, frame: Frame<S, K, L>): void;
}

interface LoaderCanvasProps<S extends { size: number; paused: boolean }, K extends string, L>
  extends Omit<HTMLAttributes<HTMLDivElement>, "color"> {
  /** The latest props. Read by `targets` and `shape` on every render, and by the scene every frame. */
  settings: S;
  /** Every number the scene reads, as the latest settings want it. Each glides to its new value. */
  targets: (s: NoInfer<S>) => Record<K, number>;
  /**
   * Geometry rebuilt when its key changes. The old shape's fade glides to 0 while the new one's glides to 1:
   * a plain cross-fade, unless `morph` links the two so the scene can move one into the other.
   */
  shape?: {
    key: (s: NoInfer<S>) => string;
    build: (s: NoInfer<S>) => L;
    /** Called when `to` replaces `from`, whose fade is `fade` at that moment. */
    morph?: (from: L, to: L, fade: number) => void;
    /** Seconds (roughly) a shape change takes. Defaults to `BLEND_SETTLE`. */
    settle?: number;
  };
  /** Seconds (roughly) each target takes to glide to a new value, by key. Unlisted keys take `SETTLE`. */
  settle?: Partial<Record<NoInfer<K> | "size", number>>;
  /** Seconds (roughly) pausing takes to coast to a stop, and resuming to get back up to speed. */
  pause?: { stop: number; start: number };
  /** Called once on mount; the returned scene keeps its own clock between frames. */
  scene: () => Scene<NoInfer<S>, K, L>;
  label: string;
}

/**
 * A square canvas that runs a scene: props glide instead of jumping, pausing coasts, shape changes
 * cross-fade or morph, reduced motion holds still, and the loop sleeps once nothing is moving.
 */
function LoaderCanvas<S extends { size: number; paused: boolean }, K extends string, L>({
  settings,
  targets,
  shape,
  settle,
  pause,
  scene,
  label,
  className,
  style,
  ...rest
}: LoaderCanvasProps<S, K, L>) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Only the first size reaches the DOM through React; after that the loop glides it.
  const [initialSize] = useState(settings.size);
  const latest = useRef({ settings, targets, shape, settle, pause, scene });
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    latest.current = { settings, targets, shape, settle, pause, scene };
    wakeRef.current?.();
  });

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!wrapper || !canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const { settings: first, shape: shapeOf, scene: makeScene } = latest.current;
    const sceneNow = makeScene();
    const glides = {} as Record<string, Glide>;
    const v = {} as Values<K>;
    let shapes = shapeOf ? [{ key: shapeOf.key(first), shape: shapeOf.build(first), fade: glide(1) }] : [];
    const frameInfo: Frame<S, K, L> = { settings: first, v, layers: [], size: 1, reduced: reduceMotion.matches };
    let shownSize = -1;
    let frame = 0;
    let last = 0;
    // Off screen or in a hidden tab, the loop sleeps; it picks up where it left off once seen again.
    // Starts asleep: the observer's first report wakes it, so a page of loaders only paints the ones in view.
    let onScreen = false;
    const visible = () => onScreen && document.visibilityState === "visible";

    const targetsNow = () => {
      const { settings: s, targets } = latest.current;
      return { ...targets(s), size: s.size, rate: s.paused ? 0 : 1 } as Record<string, number>;
    };
    for (const [k, value] of Object.entries(targetsNow())) glides[k] = glide(value);
    // Target keys stay the same while mounted, so the loop walks these lists instead of building new ones a frame.
    const glideKeys = Object.keys(glides);
    const glideList = glideKeys.map((k) => glides[k]);
    // The layers the scene sees, refilled in place each frame.
    const layers: { shape: L; fade: number }[] = [];
    frameInfo.layers = layers;

    /** Refreshes what the scene reads from the glides and shapes. */
    const read = () => {
      for (let i = 0; i < glideKeys.length; i++) (v as Record<string, number>)[glideKeys[i]] = glideList[i].value;
      frameInfo.settings = latest.current.settings;
      layers.length = shapes.length;
      for (let i = 0; i < shapes.length; i++) {
        const layer = (layers[i] ??= { shape: shapes[i].shape, fade: 0 });
        layer.shape = shapes[i].shape;
        layer.fade = shapes[i].fade.value;
      }
      frameInfo.size = Math.max(1, v.size);
      frameInfo.reduced = reduceMotion.matches;
    };

    const sync = () => {
      const { settings: s, shape: shapeOf } = latest.current;
      for (const [k, value] of Object.entries(targetsNow())) glides[k].target = value;
      if (shapeOf) {
        const key = shapeOf.key(s);
        if (key !== shapes[shapes.length - 1].key) {
          for (const shape of shapes) shape.fade.target = 0;
          const fade = glide(0);
          fade.target = 1;
          const prev = shapes[shapes.length - 1];
          const next = { key, shape: shapeOf.build(s), fade };
          shapeOf.morph?.(prev.shape, next.shape, prev.fade.value);
          shapes.push(next);
        }
      }
      // Reduced motion: hold still and apply changes at once.
      if (reduceMotion.matches) {
        glides.rate.target = 0;
        for (const g of Object.values(glides)) snap(g);
        for (const shape of shapes) snap(shape.fade);
      }
    };

    const draw = () => {
      read();
      const size = frameInfo.size;
      if (size !== shownSize) {
        shownSize = size;
        wrapper.style.width = wrapper.style.height = `${size}px`;
        canvas.style.width = canvas.style.height = `${size}px`;
        const px = Math.round(size * dpr);
        // Both sides: a fresh canvas is 300×150, so its width alone can already match (size 150 at 2x).
        if (canvas.width !== px || canvas.height !== px) canvas.width = canvas.height = px;
      }
      ctx.setTransform(canvas.width / size, 0, 0, canvas.width / size, 0, 0);
      ctx.clearRect(0, 0, size, size);
      sceneNow.draw(ctx, frameInfo);
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      let moving = false;
      const times: Partial<Record<string, number>> = latest.current.settle ?? {};
      const pauseTimes = latest.current.pause;
      for (let i = 0; i < glideKeys.length; i++) {
        const k = glideKeys[i];
        const g = glideList[i];
        // Stopping and starting take their own times; every other target its own, else `SETTLE`.
        const time =
          k === "rate"
            ? g.target > 0
              ? (pauseTimes?.start ?? START_SETTLE)
              : (pauseTimes?.stop ?? STOP_SETTLE)
            : (times[k] ?? SETTLE);
        if (stepGlide(g, dt, time)) moving = true;
      }
      const shapeSettle = latest.current.shape?.settle ?? BLEND_SETTLE;
      let gone = false;
      for (const shape of shapes) {
        if (stepGlide(shape.fade, dt, shapeSettle)) moving = true;
        if (shape.fade.target <= 0 && shape.fade.value <= 0) gone = true;
      }
      // Only rebuilt on the frame a faded-out shape finishes, not every frame.
      if (gone) shapes = shapes.filter((shape) => shape.fade.target > 0 || shape.fade.value > 0);

      if (sceneNow.advance) {
        read();
        sceneNow.advance(dt, frameInfo);
      }
      draw();
      // Sleep once everything has settled and the animation is paused, or nobody can see it.
      frame = visible() && (moving || glides.rate.value > 0) ? requestAnimationFrame(tick) : 0;
    };

    const wake = () => {
      sync();
      if (frame || !visible()) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };

    const sleepOrWake = () => {
      if (visible()) wake();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };
    const observer = new IntersectionObserver(
      (entries) => {
        onScreen = entries[entries.length - 1].isIntersecting;
        sleepOrWake();
      },
      { rootMargin: "64px" },
    );
    observer.observe(wrapper);

    wakeRef.current = wake;
    reduceMotion.addEventListener("change", wake);
    document.addEventListener("visibilitychange", sleepOrWake);
    sync();
    return () => {
      cancelAnimationFrame(frame);
      wakeRef.current = null;
      observer.disconnect();
      reduceMotion.removeEventListener("change", wake);
      document.removeEventListener("visibilitychange", sleepOrWake);
    };
  }, []);

  const wrapperStyle: CSSProperties = { width: initialSize, height: initialSize, ...style };

  return (
    <div ref={wrapperRef} role="status" aria-label={label} className={className} style={wrapperStyle} {...rest}>
      <canvas ref={canvasRef} style={{ width: initialSize, height: initialSize, display: "block" }} />
    </div>
  );
}

let probe: CanvasRenderingContext2D | null = null;

/** Resolves any CSS color to sRGB [r, g, b, a] by painting it into one pixel, so it can be blended. */
function parseColor(color: string): [number, number, number, number] {
  probe ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!probe) return [228, 228, 231, 1];
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#000"; // An invalid color leaves fillStyle as it was, so start from a known one.
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a / 255];
}

/** A CSS color as glide targets, so a color change blends instead of jumping. */
function colorTargets(color: string) {
  const [red, green, blue, alpha] = parseColor(color);
  return { red, green, blue, alpha };
}

/** The blended color as an opaque CSS color; its alpha is applied per dot through globalAlpha. */
function rgb(v: { red: number; green: number; blue: number }) {
  return `rgb(${v.red} ${v.green} ${v.blue})`;
}

/** How the dots are laid out on the sphere. */
type GlobePattern = "rings" | "fibonacci" | "grid";

/** Props every dot sphere takes. */
interface GlobeSettings {
  pattern: GlobePattern;
  dotSize: number;
  density: number;
  size: number;
  tilt: number;
  color: string;
  backOpacity: number;
  paused: boolean;
}

/**
 * A point on the unit sphere. `row` is its latitude row from the top (0 to `rows`); `step` is its
 * place in the pattern's own order, which on the spiral winds down the arms instead of the rows.
 */
type GlobePoint = { x: number; y: number; z: number; row: number; step: number };

/** Where `place` puts a point before the tilt, plus how much it shrinks (`size`) and dims (`dim`). */
type Placed = { x: number; y: number; z: number; size: number; dim: number };

/** Back dots are drawn at this fraction of `dotSize`. */
const BACK_SCALE = 0.35;

/** Rows the spiral stripe drops over one full turn around the orb, as a fraction of all rows. */
const SPIRAL_PITCH = 0.5;

function rowsOf(s: GlobeSettings) {
  return Math.max(3, Math.round(s.density));
}

function buildPoints(pattern: GlobePattern, rows: number) {
  const points: GlobePoint[] = [];

  if (pattern === "fibonacci") {
    // The spiral has no rows, so band dots by height into rows, and let the step follow its arms:
    // mixing height with how far around the orb a dot sits turns a wave into a diagonal stripe
    // winding down the sphere. The stripe's seam (where "around" wraps) sits at the back, where the dots are faintest.
    const count = Math.round(rows * rows * 1.25);
    const golden = Math.PI * (3 - Math.sqrt(5));
    const pitch = rows * SPIRAL_PITCH;
    for (let i = 0; i < count; i++) {
      const y = 1 - ((i + 0.5) / count) * 2;
      const r = Math.sqrt(1 - y * y);
      const a = i * golden;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const around = Math.atan2(-x, z) / (Math.PI * 2) + 0.5;
      points.push({ x, y, z, row: Math.round(((1 - y) / 2) * rows), step: ((1 - y) / 2) * rows + around * pitch });
    }
    return { points, steps: rows + pitch };
  }

  // Rings and grid share latitude rows; each row moves as one, so its step is its row number.
  // Poles get a single dot each.
  points.push({ x: 0, y: 1, z: 0, row: 0, step: 0 }, { x: 0, y: -1, z: 0, row: rows, step: rows });
  const cols = rows * 2;
  for (let i = 1; i < rows; i++) {
    const lat = Math.PI / 2 - (i / rows) * Math.PI;
    const y = Math.sin(lat);
    const r = Math.cos(lat);
    // Rings keep even spacing along each row; grid keeps meridians aligned.
    const n = pattern === "grid" ? cols : Math.max(1, Math.round(cols * r));
    const offset = pattern === "grid" ? 0 : (i % 2) * (Math.PI / n);
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2 + offset;
      points.push({ x: Math.cos(a) * r, y, z: Math.sin(a) * r, row: i, step: i });
    }
  }
  return { points, steps: rows };
}

/** The sphere's points, plus scratch space for projecting and depth-sorting them each frame. */
interface GlobeShape {
  pattern: GlobePattern;
  points: GlobePoint[];
  rows: number;
  /** The last step on the orb, so a sweep from step 0 to `steps` crosses all of it. */
  steps: number;
  placed: Placed[];
  order: number[];
  // Each row's own spin angle, for animations that turn rows separately. Accumulated so
  // timing changes mid-turn bend the motion instead of jumping it.
  rowAngles: Float64Array;
  rowSin: Float64Array;
  rowCos: Float64Array;
  /** This orb's fade as of the last frame: 0 to 1 while it morphs in, 1 to 0 while it morphs out. */
  fade: number;
  /** Set while this orb morphs in: each point sets off from `from`'s point `source[i]`. */
  arrival: { from: GlobeShape; source: Int32Array; frozen: number | null } | null;
  /**
   * Set while this orb morphs out. Points some new point set off from (`kept`) hand over to it at once;
   * the rest travel into `to`'s point `target[i]` and fade on the way.
   */
  leaving: { to: GlobeShape; target: Int32Array; kept: Uint8Array; start: number } | null;
}

function buildGlobe(s: GlobeSettings): GlobeShape {
  const rows = rowsOf(s);
  const { points, steps } = buildPoints(s.pattern, rows);
  return {
    pattern: s.pattern,
    points,
    rows,
    steps,
    placed: points.map((): Placed => ({ x: 0, y: 0, z: 0, size: 1, dim: 1 })),
    order: points.map((_, i) => i),
    rowAngles: new Float64Array(rows + 1),
    rowSin: new Float64Array(rows + 1),
    rowCos: new Float64Array(rows + 1).fill(1),
    fade: 1,
    arrival: null,
    leaving: null,
  };
}

/** For each point in `to`, the closest point in `from` on the sphere. */
function nearest(from: GlobePoint[], to: GlobePoint[]) {
  const out = new Int32Array(to.length);
  for (let i = 0; i < to.length; i++) {
    const p = to[i];
    let best = -Infinity;
    for (let j = 0; j < from.length; j++) {
      const q = from[j];
      const dot = p.x * q.x + p.y * q.y + p.z * q.z;
      if (dot > best) {
        best = dot;
        out[i] = j;
      }
    }
  }
  return out;
}

/**
 * Links an orb to the one replacing it, so the same dots travel into the new layout instead of
 * the two cross-fading. Every new dot sets off from its closest old dot; old dots no new one picked
 * glide into their closest new dot and fade out there.
 */
function morphGlobe(from: GlobeShape, to: GlobeShape, fade: number) {
  // A change mid-morph: hold the old orb where it got to, and set off from there.
  if (from.arrival) {
    if (fade < 1) from.arrival.frozen = fade;
    else from.arrival = null;
  }
  const source = nearest(from.points, to.points);
  const kept = new Uint8Array(from.points.length);
  for (const j of source) kept[j] = 1;
  to.arrival = { from, source, frozen: null };
  from.leaving = { to, target: nearest(to.points, from.points), kept, start: Math.max(1e-3, fade) };
}

/** Identifies an orb's geometry; a pattern or density change morphs the old orb's dots into the new one. */
function globeKey(s: GlobeSettings) {
  return `${s.pattern}:${rowsOf(s)}`;
}

/**
 * Dots only travel to their nearest spot in the new layout, a short way, so a pattern or density change
 * takes the same ~300ms as switching animation: every structural change in the row blends at one pace.
 */
const globeShape = { key: globeKey, build: buildGlobe, morph: morphGlobe, settle: BLEND_SETTLE };

/** The globe's own glide targets; spread these into a component's targets. */
function globeTargets(s: GlobeSettings) {
  return { ...colorTargets(s.color), dotSize: s.dotSize, tilt: s.tilt, backOpacity: s.backOpacity };
}

type GlobeKey = keyof ReturnType<typeof globeTargets>;

function lerpPlaced(a: Placed, b: Placed, t: number) {
  b.x = a.x + (b.x - a.x) * t;
  b.y = a.y + (b.y - a.y) * t;
  b.z = a.z + (b.z - a.z) * t;
  b.size = a.size + (b.size - a.size) * t;
  b.dim = a.dim + (b.dim - a.dim) * t;
}

/**
 * Places, tilts, depth-sorts and paints every orb on screen. `placeFor` is called once per orb and
 * returns how to place each of its points; far dots shrink and fade, so only placement varies.
 * While a pattern changes, dots are placed partway between the old orb's motion and the new one's.
 */
function drawGlobe<S, K extends string, L extends GlobeShape>(
  ctx: CanvasRenderingContext2D,
  { v, layers, size }: Frame<S, K | GlobeKey, L>,
  radius: number,
  placeFor: (shape: L) => (point: GlobePoint, out: Placed) => void,
) {
  const dotSize = Math.max(0, v.dotSize);
  const backOpacity = v.backOpacity;
  const center = size / 2;
  const tiltRad = (v.tilt * Math.PI) / 180;
  const sinT = Math.sin(tiltRad);
  const cosT = Math.cos(tiltRad);

  const placers = new Map<L, (point: GlobePoint, out: Placed) => void>();
  // The last orb asked for and its placer: nearly every lookup is the same orb as the one before, so this skips
  // the map for almost every dot.
  let lastShape: L | null = null;
  let lastPlace: ((point: GlobePoint, out: Placed) => void) | null = null;
  const placerOf = (shape: L) => {
    if (shape === lastShape) return lastPlace!;
    let place = placers.get(shape);
    if (!place) placers.set(shape, (place = placeFor(shape)));
    lastShape = shape;
    lastPlace = place;
    return place;
  };
  const scratch: Placed[] = [];
  const toward: Placed = { x: 0, y: 0, z: 0, size: 1, dim: 1 };

  /** Where point `i` shows: its own motion, or partway there from the orb it is morphing in from. */
  const placeAt = (shape: L, i: number, out: Placed, depth = 0) => {
    out.size = out.dim = 1;
    placerOf(shape)(shape.points[i], out);
    const arrival = shape.arrival;
    if (!arrival) return;
    const t = arrival.frozen ?? shape.fade;
    if (t >= 1) return;
    const start = (scratch[depth] ??= { x: 0, y: 0, z: 0, size: 1, dim: 1 });
    placeAt(arrival.from as L, arrival.source[i], start, depth + 1);
    lerpPlaced(start, out, t);
  };

  for (const layer of layers) {
    const { shape } = layer;
    shape.fade = layer.fade;
    // Arrived: let go of the old orb.
    if (shape.arrival && !shape.leaving && shape.fade >= 1) shape.arrival = null;
  }

  ctx.fillStyle = rgb(v);
  for (const { shape, fade } of layers) {
    const { points, placed, order, leaving } = shape;
    // 1 while a leaving orb's unpicked dots are still fully on, down to 0 as they arrive.
    const keep = leaving ? Math.min(1, Math.max(0, fade / leaving.start)) : 1;
    for (let i = 0; i < points.length; i++) {
      const p = placed[i];
      placeAt(shape, i, p);
      if (leaving) {
        if (leaving.kept[i]) p.dim = 0;
        else {
          placeAt(leaving.to as L, leaving.target[i], toward);
          lerpPlaced(p, toward, 1 - keep);
          Object.assign(p, toward);
          p.dim *= keep;
        }
      }
      // Tilt toward the viewer, so the top of the orb shows.
      const { y, z } = p;
      p.y = y * cosT - z * sinT;
      p.z = y * sinT + z * cosT;
    }
    order.sort((i, j) => placed[i].z - placed[j].z);

    const alpha = v.alpha;
    for (const i of order) {
      const p = placed[i];
      if (p.dim <= 0) continue;
      const depth = Math.min(1, Math.max(0, (p.z + 1) / 2)); // 0 = back, 1 = front
      const r = (dotSize / 2) * (BACK_SCALE + (1 - BACK_SCALE) * depth) * p.size;
      ctx.globalAlpha = alpha * (backOpacity + (1 - backOpacity) * depth) * p.dim;
      ctx.beginPath();
      ctx.arc(center + p.x * radius, center - p.y * radius, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** A CSS `cubic-bezier(x1, y1, x2, y2)` as a function of progress 0..1. */
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const ax = 3 * x1 - 3 * x2 + 1;
  const bx = 3 * x2 - 6 * x1;
  const cx = 3 * x1;
  const ay = 3 * y1 - 3 * y2 + 1;
  const by = 3 * y2 - 6 * y1;
  const cy = 3 * y1;
  const curveX = (s: number) => ((ax * s + bx) * s + cx) * s;
  const curveY = (s: number) => ((ay * s + by) * s + cy) * s;
  const slopeX = (s: number) => (3 * ax * s + 2 * bx) * s + cx;
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    // Newton's method finds the curve parameter whose x is `t`; bisection catches the flat spots.
    let s = t;
    for (let i = 0; i < 6; i++) {
      const dx = curveX(s) - t;
      const slope = slopeX(s);
      if (Math.abs(dx) < 1e-6) return curveY(s);
      if (Math.abs(slope) < 1e-6) break;
      s -= dx / slope;
    }
    let lo = 0;
    let hi = 1;
    s = t;
    for (let i = 0; i < 20; i++) {
      const x = curveX(s);
      if (Math.abs(x - t) < 1e-6) break;
      if (x < t) lo = s;
      else hi = s;
      s = (lo + hi) / 2;
    }
    return curveY(s);
  };
}

/** Strong ease-in-out, `cubic-bezier(0.77, 0, 0.175, 1)`: for things moving or morphing on screen. */
const easeInOut = cubicBezier(0.77, 0, 0.175, 1);

/**
 * Every way a dot sphere can move. Each motion turns its props into glide targets and runs a scene
 * over the shared globe geometry, so single loaders and the switchable DotGlobe draw the same thing.
 */

type GlobeFrame<K extends string> = Frame<unknown, K | GlobeKey, GlobeShape>;

/**
 * The orb's radius, the same for every motion. Where lift is in play (DotProcess, or DotGlobe whatever
 * animation it runs), it leaves room for a ring at the peak of its push, so switching animation never resizes the orb.
 */
function radiusOf({ v, size }: GlobeFrame<never>) {
  const lift = Math.max(0, (v as Partial<Record<"lift", number>>).lift ?? 0);
  return (size / 2 - Math.max(0, v.dotSize)) / (1 + lift);
}

/**
 * Seconds (roughly) each target glides for when its prop changes, shared by DotGlobe and every single
 * sphere; unlisted keys (size, dot size, tilt, lift, depth, width, timing) take `SETTLE`. Color and opacity
 * fade faster, since nothing moves. Direction flips and animation switches blend one motion into the next.
 */
const globeSettle = {
  red: FADE_SETTLE,
  green: FADE_SETTLE,
  blue: FADE_SETTLE,
  alpha: FADE_SETTLE,
  backOpacity: FADE_SETTLE,
  dir: BLEND_SETTLE,
  from: BLEND_SETTLE,
  mix_think: BLEND_SETTLE,
  mix_ponder: BLEND_SETTLE,
  mix_process: BLEND_SETTLE,
  mix_work: BLEND_SETTLE,
  mix_reason: BLEND_SETTLE,
  mix_read: BLEND_SETTLE,
  mix_transfer: BLEND_SETTLE,
  mix_search: BLEND_SETTLE,
  mix_compact: BLEND_SETTLE,
  mix_parallel: BLEND_SETTLE,
  down: BLEND_SETTLE,
};

interface ReasonSettings {
  moves: number;
  duration: number;
  gap: number;
}

/** One cube turn: a third of the orb turning about the vertical axis (a row) or the horizontal one (a column). */
type Turn = { id: number; axis: "row" | "column"; layer: -1 | 0 | 1; sign: 1 | -1 };

/** Where each dot of one orb sits while it is being twisted, in the orb's own turning frame. */
interface TwistState {
  /** The pattern itself; a solved orb sits exactly here. */
  base: Float64Array;
  /** Where each dot sits between turns. */
  pos: Float64Array;
  /** Each dot's turn about the vertical axis: a quarter, snapped so the turn lands it back on the pattern. */
  quarter: Float64Array;
  /** A column's turn over the top: a half turn, or a whole one where a half would land between the dots. */
  flip: number;
  /** Where a layer starts: dots further than this from the middle along the turn's axis are in an outer layer. */
  edge: number;
  index: Map<GlobePoint, number>;
  /** 1 for the dots in the turn under way. */
  turning: Uint8Array;
  /** Scramble turns this orb took, so a solve undoes only those (an orb that morphed in midway took fewer). */
  taken: Set<number>;
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/**
 * How far past a layer's edge a dot must sit to count as in the outer layer. The edge can fall exactly on
 * a ring's dots; without slack, rounding would put one dot of a mirrored pair in the layer and not the other.
 */
const EDGE_SLACK = 1e-7;

/** The nearest whole number of `n`ths of a circle to a quarter turn, at least one. */
function snappedQuarter(n: number) {
  return ((Math.PI * 2) / n) * Math.max(1, Math.round(n / 4));
}

function buildTwist(shape: GlobeShape): TwistState {
  const { points, rows, pattern } = shape;
  const count = points.length;
  const cols = rows * 2;
  // The spiral is symmetric under a half turn about one horizontal axis, which swaps dot i with dot count-1-i.
  // Spinning the orb so that axis is the column axis makes every column flip land the spiral back on itself.
  const frame = pattern === "fibonacci" ? (((count - 1) * GOLDEN) / 2) % Math.PI : 0;
  const sinF = Math.sin(frame);
  const cosF = Math.cos(frame);

  const base = new Float64Array(count * 3);
  const quarter = new Float64Array(count);
  points.forEach(({ x, y, z, row }, i) => {
    base[i * 3] = x * cosF + z * sinF;
    base[i * 3 + 1] = y;
    base[i * 3 + 2] = -x * sinF + z * cosF;
    // No turn about the vertical axis lands the spiral back on itself, so its rows go all the way round.
    if (pattern === "fibonacci") quarter[i] = Math.PI * 2;
    else if (pattern === "grid") quarter[i] = snappedQuarter(cols);
    else {
      // Each ring turns by its own nearest quarter of its dot spacing, so it lands on its own dots. A column
      // flip only ever swaps ring i with ring rows-i, which has as many dots, so this never changes for a dot.
      const r = Math.cos(Math.PI / 2 - (row / rows) * Math.PI);
      quarter[i] = row === 0 || row === rows ? Math.PI / 2 : snappedQuarter(Math.max(1, Math.round(cols * r)));
    }
  });

  // Thirds of the orb, like a 3×3 cube, with the cut halfway between two rows so no ring is ever split.
  const cut = Math.round(rows / 3 - 0.5) + 0.5;
  return {
    base,
    pos: base.slice(),
    quarter,
    // A half turn swaps ring i with ring rows-i; with an odd row count their dots sit half a step apart.
    flip: pattern === "rings" && rows % 2 === 1 ? Math.PI * 2 : Math.PI,
    edge: Math.cos((cut / rows) * Math.PI),
    index: new Map(points.map((p, i) => [p, i])),
    turning: new Uint8Array(count),
    taken: new Set(),
  };
}

/** Rotates dot `i` of `pos` by `angle` for `turn`, into `out`. */
function rotateDot(pos: Float64Array, i: number, turn: Turn, angle: number, out: { x: number; y: number; z: number }) {
  const x = pos[i * 3];
  const y = pos[i * 3 + 1];
  const z = pos[i * 3 + 2];
  const sinA = Math.sin(angle);
  const cosA = Math.cos(angle);
  if (turn.axis === "row") {
    out.x = x * cosA + z * sinA;
    out.y = y;
    out.z = -x * sinA + z * cosA;
  } else {
    out.x = x;
    out.y = y * cosA - z * sinA;
    out.z = y * sinA + z * cosA;
  }
}

/**
 * The orb scrambles and solves itself like a twisty cube. Each turn spins a third of it, a row about the
 * vertical axis or a column over the top; after `moves` turns the same turns play back in reverse.
 */
const reasonMotion = {
  targets(s: ReasonSettings) {
    return { moves: s.moves, duration: s.duration, gap: s.gap };
  },
  scene(): Scene<unknown, "moves" | "duration" | "gap" | GlobeKey, GlobeShape> {
    type V = Values<"moves" | "duration" | "gap" | GlobeKey>;
    const states = new WeakMap<GlobeShape, TwistState>();
    const stateOf = (shape: GlobeShape) => {
      let state = states.get(shape);
      if (!state) states.set(shape, (state = buildTwist(shape)));
      return state;
    };

    let scramble: Turn[] = [];
    let nextId = 0;
    // The loop runs scramble turns, a hold, the solve (the scramble undone, last turn first), then a rest.
    let stage: "scramble" | "hold" | "solve" | "rest" = "rest";
    let at = 0;
    // Progress through the current turn or pause (0–1), advanced by rate so pausing coasts to a stop.
    let t = 1;

    const current = (): Turn | null => {
      if (stage === "scramble") return scramble[at];
      if (stage === "solve") {
        const turn = scramble[scramble.length - 1 - at];
        return { ...turn, sign: turn.sign === 1 ? -1 : 1 };
      }
      return null;
    };

    const newScramble = (v: V) => {
      const out: Turn[] = [];
      for (let k = 0; k < Math.max(1, Math.round(v.moves)); k++) {
        const prev = out[k - 1];
        let turn: Turn;
        // Never the same layer twice in a row, or the two turns would read as one.
        do {
          turn = {
            id: nextId++,
            axis: Math.random() < 0.5 ? "row" : "column",
            layer: (Math.floor(Math.random() * 3) - 1) as Turn["layer"],
            sign: Math.random() < 0.5 ? 1 : -1,
          };
        } while (prev && prev.axis === turn.axis && prev.layer === turn.layer);
        out.push(turn);
      }
      return out;
    };

    /** Picks the dots in `turn`'s layer, on every orb that took part in it. */
    const begin = (turn: Turn, shapes: GlobeShape[]) => {
      for (const shape of shapes) {
        const state = stateOf(shape);
        const { pos, turning, edge, taken } = state;
        turning.fill(0);
        if (stage === "solve" && !taken.has(turn.id)) continue;
        const offset = turn.axis === "row" ? 1 : 0;
        for (let i = 0; i < turning.length; i++) {
          const c = pos[i * 3 + offset];
          const layer = c > edge + EDGE_SLACK ? 1 : c < -edge - EDGE_SLACK ? -1 : 0;
          if (layer === turn.layer) turning[i] = 1;
        }
      }
    };

    /** Settles every turning dot where the turn left it. */
    const commit = (turn: Turn, shapes: GlobeShape[]) => {
      const out = { x: 0, y: 0, z: 0 };
      for (const shape of shapes) {
        const state = stateOf(shape);
        const { pos, turning, quarter, flip, taken } = state;
        let moved = false;
        for (let i = 0; i < turning.length; i++) {
          if (!turning[i]) continue;
          moved = true;
          rotateDot(pos, i, turn, (turn.axis === "row" ? quarter[i] : flip) * turn.sign, out);
          pos[i * 3] = out.x;
          pos[i * 3 + 1] = out.y;
          pos[i * 3 + 2] = out.z;
        }
        turning.fill(0);
        if (!moved) continue;
        if (stage === "scramble") taken.add(turn.id);
        else taken.delete(turn.id);
        // Solved: snap exactly back onto the pattern so rounding never builds up.
        if (stage === "solve" && taken.size === 0) pos.set(state.base);
      }
    };

    /** Seconds the current stage's step lasts. */
    const lengthOf = (v: V) => (stage === "hold" || stage === "rest" ? Math.max(0, v.gap) : Math.max(0.05, v.duration));

    /** Moves on from a finished step to the next one. */
    const finish = (v: V, shapes: GlobeShape[]) => {
      const turn = current();
      if (turn) commit(turn, shapes);
      t = 0;
      if (stage === "scramble" && ++at >= scramble.length) [stage, at] = ["hold", 0];
      else if (stage === "hold") [stage, at] = ["solve", 0];
      else if (stage === "solve" && ++at >= scramble.length) [stage, at] = ["rest", 0];
      else if (stage === "rest") [stage, at, scramble] = ["scramble", 0, newScramble(v)];
      const next = current();
      if (next) begin(next, shapes);
    };

    let turnNow: Turn | null = null;

    return {
      advance(dt, { v, layers }) {
        const shapes = layers.map((layer) => layer.shape);
        let left = dt * v.rate;
        // Several short steps can pass in one frame (a zero gap takes none at all); cap it so nothing spins.
        for (let guard = 0; guard < 64 && (left > 0 || t >= 1); guard++) {
          if (t >= 1) {
            finish(v, shapes);
            continue;
          }
          const length = lengthOf(v);
          const need = (1 - t) * length;
          if (left < need) {
            t += left / length;
            left = 0;
          } else {
            left -= need;
            t = 1;
          }
        }
        turnNow = current();
      },
      draw(ctx, frame) {
        const turn = turnNow;
        // A cube turn is a part moving across the orb and landing: strong ease-in-out, so it sets off
        // decisively and settles softly onto the pattern.
        const eased = turn ? easeInOut(Math.min(1, t)) : 0;
        // The shared radius, so in DotGlobe switching to twist never resizes the orb.
        drawGlobe(ctx, frame, radiusOf(frame), (shape) => {
          const { pos, turning, quarter, flip, index } = stateOf(shape);
          // Drawn in the turning frame, so columns always flip about the screen's horizontal axis.
          return (point, placed) => {
            const i = index.get(point) ?? 0;
            if (turn && turning[i]) {
              rotateDot(pos, i, turn, (turn.axis === "row" ? quarter[i] : flip) * turn.sign * eased, placed);
            } else {
              placed.x = pos[i * 3];
              placed.y = pos[i * 3 + 1];
              placed.z = pos[i * 3 + 2];
            }
          };
        });
      },
    };
  },
};
