# Card Parallax Rendering Spec

Source of truth: each card's exported `layout.json`. Use its values as-is; formulas below are for implementation of the background/pivot row shifts and for verification. Parallax runs only in detail/tilt view. Hand, list, board and home use the static composite image.

## Canvas and static layout

- Canvas 832x1216. Percent values: x = % of width, y = % of height, origin top-left.
- Draw only layers present in JSON, in ascending `zIndex`. Do not reorder by kind.
- Each layer image: aspect-preserving center fit (object-contain), never stretched.
- Layer transform order: translate(`position.offsetXPercent`, `position.offsetYPercent`) -> rotate(`rotationDeg`) -> scale(`scalePercent`/100).
- Transform origin: background (and legacy `effect`) 50%/50%; main/sub/plant 50% / `anchorYPercent`.
- `canvas.cardFrame` (7 / 2.44 / 86 / 95.12) is a guide frame, not a mask. Draw outside it.
- No zoom correction; static scale is 1.0.

## Tilt input and synchronization

- Pointer input `t = (tx, ty)`, normalized from card center, each component -1..1. Full tilt is |t| = 1 in the pointer direction.
- `rotateY = tx * tilt.maxTiltDeg`; `rotateX = -ty * tilt.maxTiltDeg`. Read `maxTiltDeg` per card (effective value, mostly 8.75, some 10).
- Rotation axis is always (50%, 50%), never the horizon.
- Perspective: `700 * (displayWidth / 520)` px.
- Compute the displayed tilt once per frame (single rAF clock) and apply that same value in the same frame to card rotation, every DOM layer, markers/particles/gloss/shadow, and canvas row-shift rendering. Do not let canvas layers lag DOM layers by a frame, and do not rebase interpolation from a stale drawn value. Hover smoothing 80ms linear, release 300ms, same easing for DOM and canvas.

## Non-background layers

- Shift = `layers[].parallaxAtFullTilt * t`. This is the final value with scale already applied. Never multiply by `parallaxScalePercent` again. `tiltShiftPercent` is a duplicate; `groundFactor` is reference only.
- Sign as in JSON (negative = opposite the tilt). Intermediate tilt scales linearly with `t`.
- The background layer's own `parallaxAtFullTilt` must not be applied as a plane shift; background motion comes only from `tilt.background` below.

### Anchor-pivot layers (`layers[].pivotLean`, optional)

Only grounded layers with `pivotLean` use row-wise shifting; all others use the uniform shift above.

```
shift(y) = parallaxAtFullTilt
         - pivotLean.strengthPercent * tanh((y - pivotLean.anchorYPercent) / pivotLean.curveScalePercent)
```
per component, then multiplied by `t`. `y` is height in % (0 top, 100 bottom). `strengthPercent.y` is already converted; use as-is.

- At `y = anchorYPercent`, shift equals `parallaxAtFullTilt`, which equals the background ground shift at that height: the foot stays glued to the ground.
- Above the anchor the shift is smaller (upper part stable); below it is larger. Extra displacement is capped by `strengthPercent`.
- Do not use this layer's `parallaxScalePercent`.
- Apply the layer transform inside the row shift, same order as the editor preview.

## Background

Read per card: `h = tilt.background.horizonYPercent` (never hardcode 50), `S = tilt.background.skyShiftAtFullTiltPercent` (final value, scale and swing already applied), `M = tilt.background.groundGradient.maxShiftAtFullTiltPercent`, `k = (tilt.background.uniformBlendPercent ?? 0) / 100`, `s = (tilt.background.skyGradientPercent ?? 0) / 100`.

Apply the background layer's own transform to the whole background first, then shift rows inside it. Row shift at height `y` (%), before multiplying by `t`:

```
f(y)  = clamp((y - h) / max(100 - h, epsilon), 0, 1) ^ 1.25      // ground factor, 0 at/above horizon
G(y)  = M * ((1 - k) * f(y) + k)                                   // ground gradient
w(y)  = 1 - smoothstep(clamp((y - (h - 10)) / 20, 0, 1))           // horizon transition weight
base(y) = G(y) + (S - M * k) * w(y)                                // conventional sky + ground

if y < h and s > 0 and h > 0:
    g = ((h - y) / h) ^ 1.25
    grad(y) = M * ((1 - k) * g + k) + (S - M * k) * (1 - w(y))     // symmetric sky gradient
    shift(y) = (1 - s) * base(y) + s * grad(y)
else:
    shift(y) = base(y)
```

Properties that must hold:

- `k = 0, s = 0`: conventional behavior. Sky shifts uniformly by `S`; ground is 0 at the horizon and `M` at the bottom.
- `k = 1`: whole background including sky and horizon shifts uniformly by `M` (= `S`). Bottom maximum never changes with `k`; upper parts catch up.
- `s = 1`: top edge shifts by `M`, same as the bottom; shift grows with distance above the horizon; continuous at the horizon. No effect below the horizon, and no effect when `h = 0` or `k = 1`.
- Horizon transition: within `h +/- 10`, `base` blends sky and ground smoothly (midpoint at `y = h`); outside that band values are exactly the conventional ones. No immobile band, no step.
- Grounded layers' `parallaxAtFullTilt` already includes `k`; layer code needs no `k` handling. If the anchor lies within `h +/- 10`, rendered ground and foot may differ by at most about 1.5px at 520px reference width, decaying to 0 at `h + 10`. This is accepted; do not change layer values to compensate.

### Row-shift rendering quality

- Use continuous row-wise shifting (canvas strips or shader) for background and pivot layers, sky side included. Strip height about 2px at display size; adjacent-strip shift difference at full tilt and 520px reference width at most about 0.3px.
- No feathered crossfade between bands (it shows as double image on patterned ground). The old "40 bands + feather + overlap" method is abolished. `groundGradient.bands` in JSON is not a target; ignore it.

## JSON fields

- `canvas { width, height, cardFrame { xPercent, yPercent, widthPercent, heightPercent } }`
- `tilt { maxTiltDeg, perspectivePx, perspectiveReferenceWidthPx, rotationAxisYPercent (=50), background { horizonYPercent, skyShiftAtFullTiltPercent {x,y}, uniformBlendPercent?, skyGradientPercent?, groundGradient { bands, maxShiftAtFullTiltPercent {x,y} } } }`
- `layers[] { kind, sourceKind, displayName, zIndex, motion (grounded|floating|background), file, position { offsetXPercent, offsetYPercent }, scalePercent, rotationDeg, anchorYPercent, parallaxAtFullTilt { shiftXPercent, shiftYPercent }, parallaxScalePercent (reference), tiltShiftPercent (duplicate), groundFactor (reference), pivotLean? { strengthPercent {x,y}, strengthPxAtReferenceWidth, referenceWidthPx, curve, curveScalePercent, anchorYPercent, note } }`
- Optional fields absent = feature off: `uniformBlendPercent` absent means k=0, `skyGradientPercent` absent means s=0, `pivotLean` absent means uniform shift. Cards without them must render exactly as before.
- `iconFrame`, icon PNG and effect text are not used for rendering.

## Data freshness

- JSON exported before 2026-11-13 has obsolete large parallax values: re-export.
- JSON exported before 2026-12-10 has the old floating vertical ratio (1:1 instead of 13/30) and old tilt angle: re-export, or convert old data once on the game side. Never apply the conversion to new JSON.
- Cards whose background parallax scale is not 100% must be re-exported: older JSON lacked the scale in `skyShiftAtFullTiltPercent`.

## Verification values

- Nemophila: background max shift (-5.77, -1.71); main at scale 0% = (0, 0); sub at scale 200%, anchor 100% = (-11.54, -3.42).
- Grounded layer, anchor 90%, horizon 50%, scale 100%, k=0: (-4.36, -1.29).
- Swing k=1, background scale 100%: sky, horizon and bottom all (-5.77, -1.71); grounded main at scale 30% = (-1.73, -0.51) regardless of anchor; sub at 70% = (-4.04, -1.20).
- Floating layer (banana sub, 3 layers, front, scale 170%): (-9.15, -2.71).
- Sky gradient k=0, background scale 100%, h=50, s=1, S=(-0.58,-0.26), M=(-5.77,-1.71): y=0 -> (-5.77,-1.71); y=25 -> about (-2.43,-0.72); y=50 -> (-0.29,-0.13), continuous. At s=0.5, y=25: x about -1.50.
- Pivot k=1, background scale 100%, anchor 80%, strength 14px: `parallaxAtFullTilt` = (-5.77,-1.71), `strengthPercent` = (2.69, 0.80); y=0 -> about (-3.17,-0.94); y=100 -> (-7.01,-2.08).

## Acceptance checks

- Static: scaled/rotated layer feet match the editor preview.
- Full tilt, k=0/s=0 card: horizon area barely moves, bottom moves most, feet neither float nor slide.
- Horizon not 50%: card frame tilt unchanged.
- `uniformBlendPercent > 0`: background top swings about as much as the bottom; small-scale main stays relatively stable; background edges do not show at full tilt (background is pre-scaled in the editor).
- No visible band seams at rest or tilted, including patterned ground, zoomed. No immobile band or step at the horizon.
- `pivotLean` card: anchor stays glued to the ground at full tilt, upper part visibly more stable. Cards without `pivotLean` move exactly as before.
- `skyGradientPercent` card: above-horizon shift grows with distance from horizon (s=1: top = bottom), continuous at horizon, below horizon and grounded layers unchanged. Cards without it move exactly as before.
- Background and layers stay in sync during fast pointer sweeps and on release: no one-frame background lag.
