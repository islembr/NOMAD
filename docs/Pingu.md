# Pingu on the native expedition page

Pingu initializes automatically at `/expedition` and idles on the existing mission summary. The national page keeps its graphite palette, document scrolling, field links and navigation. The first movement command starts hazards and the stage clock. Hide Pingu disposes the session. Show Pingu starts a fresh session.

## Controls

| Action | Input |
| --- | --- |
| Move | Left/right, A/D or Q/D |
| Jump | Up, Space, W or Z |
| Drop through a card | Down or S |
| Snowball | X or F |
| Pause/resume | Escape or the compact Pause/Resume control |
| Restart all three stages | Restart |
| Sound | Mute or Pause → Options |
| Suspend and remove actors | Hide Pingu |

Keyboard commands apply when focus is outside inputs, links, buttons and editable controls. Native scrolling remains available by wheel or touch and through keyboard scrolling while paused or hidden. Touch buttons appear on narrow screens and coarse pointers. Backgrounding the page pauses the game. Audio initializes only after an input gesture.

## Page geometry and retained mechanics

The React mission summary wrapper is the stable base. The three original field links are ledges. These nodes keep their original DOM content, links and layout. An absolute, pointer-transparent layer contains the fish, snowballs, bear and flood. Page clicks pass through actors to the underlying links.

The adapted teammate engine retains gravity (1800 px/s²), movement (260 px/s), jumping (720 px/s), frame animation, three-hit snowball combat and bear patrol/chase behavior. Each physics pass measures actual element rectangles relative to the page root. Scrolling moves actors with the document. Layout shifts carry a standing penguin with its supporting element, and width changes safely reset actor positions. Moving ledges shift by only eight pixels so page content stays readable.

Three short stages reuse the same page:
1. Expedition Journal has ice ledges which lose collision after sustained contact and recover after three seconds.
2. Equipment and Supplies adds a moving link and a ghost link whose collision disappears periodically. A dashed outline communicates the unavailable surface while the website link stays usable.
3. Emergency Survival Mission adds a translucent rising flood once movement begins. The fish on the last field link ends each stage.

Drop-through is necessary because the full-width mission summary would otherwise prevent descent to the field links. Every stage begins above that summary. Collecting a fish immediately advances to the next environment. Three caches complete the expedition.

## Registering future page elements

Within ExpeditionGame, use one `data-pingu-platform="base"` and ordered `data-pingu-platform="ledge"` attributes on existing content. The final ledge anchors the collectible and the first hosts the bear. Avoid adding duplicate elements for terrain. Optional `data-pingu-effect` values `bounce` and `balance` use the retained trampoline and tilting-surface logic when a future layout needs them. Current expedition content uses the ordinary card surfaces.

Keep upward gaps under the approximately 144 px jump apex, and horizontal gaps within the movement range of a jump. A new layout needs a playthrough at its supported widths. Form elements and navigation retain browser interactions. There is no automatic camera scrolling or generated level screen.

## Lifecycle and attribution

React mounts one instance in an effect. Disposal cancels its animation frame, aborts keyboard, pointer and visibility listeners, disconnects its ResizeObserver, clears dialogue timers, closes audio and restores each registered element’s original classes and inline styles. Hide/show and route navigation use this same lifecycle.

Adapted from the teammate’s native HTML/CSS/JavaScript game delivered in `pingu-mini-game.rar`. The archive is preserved. The supplied penguin and polar bear sprite sheets and synthesized Web Audio effects are reused. The source references KPS, but official mascot identity has not been independently established. The music slots have no supplied tracks.

Preferences and progress use the existing `expedition.pingu.settings.v1` and `expedition.pingu.save.v1` local-storage keys. The application backend is not involved.

## Challenge compliance

| Requirement | Demonstration |
| --- | --- |
| Play in the national HTML page | Pingu appears automatically alongside the mission content. |
| Actual HTML as gameplay | The original mission summary and destination links provide measured collision surfaces. |
| Mascot | Supplied animated penguin retained, official provenance still unverified. |
| Interaction and originality | Three environments change how the actual links behave as terrain. Snowballs, a bear and a flood remain lightweight page overlays. |

## Validation and limitations

Browser interaction verified automatic appearance, movement, jumping, all three stage completions through ordinary key presses, clickable field navigation during play, return visits and hiding actors. A controlled browser fixture passed 18 checks covering frame cleanup, form input exclusion, pause, natural collisions, and all three stage transitions at both 900 px and 360 px widths. The fixture uses the same engine with controlled frame timing.

The compact route intentionally replaces the former long vertical courses. Legacy narrative menus remain available from Pause, while normal progression uses the compact stage label. Full-screen gameplay is omitted to keep navigation and hide controls available. Physical touchscreen input and audible output require owner verification. All 17 Sentinel regression tests passed. Frontend/backend type checks, lint and production builds passed. Windows initially denied writes inside the generated .next directory; the standard build passed after explicit output-directory access was granted.
