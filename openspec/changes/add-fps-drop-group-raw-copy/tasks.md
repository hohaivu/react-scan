## 1. Export Payload Design

- [x] 1.1 Define the cleaned raw export shape for collapsed FPS drop groups
- [x] 1.2 Define the aggregation rules for summary statistics and repeated grouped-fiber offenders
- [x] 1.3 Define which existing dropped-frame fields are preserved, renamed, or omitted in copied output

## 2. History View UX

- [x] 2.1 Add a group-level copy action to collapsed FPS drop rows in the slowdown history
- [x] 2.2 Ensure the copy action is separated from expand/collapse interaction
- [x] 2.3 Add copied-state feedback for the group copy action

## 3. Export Generation

- [x] 3.1 Implement formatter logic that builds one payload from all events in a collapsed FPS drop group
- [x] 3.2 Include summary statistics, per-event evidence, and aggregated offender evidence in the copied payload
- [x] 3.3 Exclude non-serializable and low-value fields from copied output
- [x] 3.4 Add explicit timing semantics or notes so exported raw data does not imply false precision

## 4. Verification

- [ ] 4.1 Verify a grouped FPS drop can be copied without opening individual events
- [ ] 4.2 Verify copied data includes all grouped events and aggregated offender evidence
- [ ] 4.3 Verify copied output remains serializable and readable for external AI tools
