## ADDED Requirements

### Requirement: User can copy raw evidence for a collapsed FPS drop group
The notifications history SHALL provide a copy action for a collapsed FPS drop group so the user can export all grouped FPS-drop evidence in one operation.

#### Scenario: Copy grouped FPS-drop evidence
- **WHEN** a collapsed FPS drop group is shown in the slowdown history
- **THEN** the UI shows a copy action for that group
- **AND** invoking the action copies a single payload containing evidence for all FPS-drop events in the group

#### Scenario: Copy action does not require selecting individual events
- **WHEN** the user wants to export a collapsed FPS drop group
- **THEN** the user does not need to open each underlying event detail view
- **AND** the group copy action works directly from the grouped history row

### Requirement: Group export includes summary and per-event evidence
The copied FPS-drop group payload MUST include enough raw evidence for downstream tools to inspect both repeated patterns and individual events.

#### Scenario: Group export includes summary statistics
- **WHEN** grouped FPS-drop evidence is copied
- **THEN** the payload includes the number of events in the group
- **AND** the payload includes a time range for the grouped events
- **AND** the payload includes grouped FPS statistics
- **AND** the payload includes grouped timing statistics

#### Scenario: Group export includes per-event evidence
- **WHEN** grouped FPS-drop evidence is copied
- **THEN** the payload includes each event's identifier
- **AND** the payload includes each event's timestamp
- **AND** the payload includes each event's FPS value
- **AND** the payload includes each event's timing values
- **AND** the payload includes each event's grouped fiber render evidence

#### Scenario: Group export includes aggregated offender evidence
- **WHEN** grouped FPS-drop evidence is copied
- **THEN** the payload includes aggregated grouped-fiber evidence across the full group
- **AND** repeated offenders are merged into stable aggregate entries
- **AND** each aggregate entry includes appearance frequency and accumulated timing evidence

### Requirement: Group export omits noisy or non-serializable fields
The copied FPS-drop group payload MUST exclude fields that are not useful for agent-assisted debugging or cannot be copied reliably.

#### Scenario: Export omits non-serializable DOM references
- **WHEN** grouped FPS-drop evidence is copied
- **THEN** the payload does not include DOM element references
- **AND** the payload does not include other non-serializable browser objects

#### Scenario: Export omits low-value bookkeeping fields
- **WHEN** grouped FPS-drop evidence is copied
- **THEN** the payload excludes internal UI bookkeeping fields
- **AND** the payload excludes fields that are always null or otherwise provide no debugging value

### Requirement: Group export uses safe timing semantics
The copied FPS-drop group payload MUST avoid implying more precision or separation than the current instrumentation provides.

#### Scenario: Export labels coarse timing clearly
- **WHEN** grouped FPS-drop evidence is copied
- **THEN** coarse measured duration values are labeled in a way that does not imply they are exact non-render remainder buckets
- **AND** the payload distinguishes coarse measured duration from aggregated React render timing

#### Scenario: Export warns about timing interpretation
- **WHEN** grouped FPS-drop evidence is copied
- **THEN** the payload includes wording or field semantics that make it clear timing values may be coarse or overlapping
