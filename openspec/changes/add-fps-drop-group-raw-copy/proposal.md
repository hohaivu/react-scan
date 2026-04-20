## Why

React Scan can copy prompt data for a single slowdown event, but grouped FPS drops in the history view do not provide a one-click way to export all underlying evidence. This slows down debugging loops and makes it harder to give AI agents the repeated raw evidence needed to identify shared causes across multiple FPS drops.

## What Changes

- Add a group-level raw data export action for collapsed FPS drop groups in the slowdown history view.
- Define a stable raw export payload that includes group summary statistics, per-event evidence, and aggregated offender evidence across the group.
- Use safer export naming for timing fields so copied data does not imply false precision or disjoint timing buckets.
- Exclude noisy and non-serializable fields from copied group data.

## Capabilities

### New Capabilities
- `fps-drop-group-export`: Export raw evidence for a collapsed FPS drop group in a single copy action.

### Modified Capabilities

## Impact

- Affected code in notifications history UI, collapsed FPS drop group rendering, and prompt/export utilities.
- Introduces a new user-facing raw export format for agent-assisted debugging.
- Clarifies semantics for exported timing fields without changing runtime instrumentation.
