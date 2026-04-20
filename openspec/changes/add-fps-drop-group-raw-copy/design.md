## Context

React Scan already captures coarse FPS-drop evidence and exposes single-event copy actions through the notifications detail views. Grouped FPS drops are collapsed in the history list, but the grouped row only supports expand/collapse. Users who want to debug recurring slowdowns with AI agents must manually copy multiple individual events, and the current dropped-frame timing model uses field names such as `otherTime` that suggest a clean timing partition even though the value is currently sourced from a coarse latency window.

## Goals / Non-Goals

**Goals:**
- Add one-click export for collapsed FPS drop groups.
- Export raw evidence that is easy for both humans and agents to inspect.
- Preserve per-event evidence while also summarizing repeated offenders across the group.
- Avoid exporting misleading or non-serializable fields.
- Make copied timing labels safer without changing existing instrumentation behavior.

**Non-Goals:**
- Redesign the underlying FPS-drop detection algorithm.
- Change how long-render events are measured or classified at runtime.
- Add embedded AI analysis or automatic recommendations as part of this change.

## Decisions

### 1. Export from the collapsed FPS-drop row
The grouped row is the closest place to user intent: the user is looking at repeated FPS drops and wants all evidence at once. Adding the action here removes repeated navigation through per-event detail views.

**Alternative considered:** Reuse the existing single-event Optimize tab only. Rejected because it preserves the current repetitive workflow and does not expose repeated patterns across events.

### 2. Export one structured payload with three layers
The copied payload will contain:
- group summary statistics
- per-event raw evidence
- aggregated grouped-fiber evidence across the full set

This structure lets an agent quickly reason about repeated patterns while still allowing a human to audit the raw per-event details.

**Alternative considered:** Concatenate existing single-event prompts. Rejected because it is verbose, repetitive, and forces the receiver to merge repeated offenders manually.

### 3. Use safer names in copied output
The current dropped-frame path maps a coarse measured latency window into `otherTime`, which sounds like a non-render remainder. The export should prefer labels such as `measurementDuration` or clearly annotate timing fields so copied data does not imply exact bucket separation.

**Alternative considered:** Preserve current UI names exactly. Rejected for the export path because downstream agents are likely to over-interpret the field semantics.

### 4. Exclude noisy and non-serializable evidence
The export will omit DOM `elements`, `parents` sets, UI bookkeeping fields, and always-null memory values. This keeps payloads serializable, compact, and focused on evidence that helps debugging.

**Alternative considered:** Dump full internal event objects. Rejected because the payload becomes noisy, unstable, and harder to consume.

## Risks / Trade-offs

- **Users may assume exported timing buckets are exact** → Add explicit wording that copied timing is coarse and may overlap.
- **Large FPS-drop groups may create long payloads** → Keep the format structured and compact, with summary-first ordering and omission of noisy fields.
- **Grouping consecutive FPS drops does not guarantee same root cause** → Make the export describe the data as a grouped history cluster rather than a guaranteed shared-cause cluster.
- **Adding an action inside the grouped row can conflict with expand/collapse behavior** → Separate the copy action hit target from the expand/collapse hit target.
