import { describe, expect, it } from 'vitest';
import {
  buildCollapsedDroppedFrameGroupExport,
  serializeCollapsedDroppedFrameGroupExport,
} from './collapsed-event';
import type { CollapsedDroppedFrame } from './collapsed-event';

const createEvent = (
  overrides: Partial<CollapsedDroppedFrame['events'][number]> & {
    id: string;
    timestamp: number;
    fps: number;
  },
) =>
  ({
    kind: 'dropped-frames',
    groupedFiberRenders: [
      {
        id: `${overrides.id}-fiber-a`,
        name: 'Button',
        count: 2,
        changes: {
          props: [{ name: 'disabled', count: 2 }],
          state: [],
          context: [],
        },
        totalTime: 12,
        elements: [{} as Element],
        deletedAll: false,
        parents: new Set(['root']),
        hasMemoCache: false,
        wasFiberRenderMount: false,
      },
      {
        id: `${overrides.id}-fiber-b`,
        name: 'List',
        count: 1,
        changes: {
          props: [],
          state: [{ index: 0, count: 1 }],
          context: [],
        },
        totalTime: 6,
        elements: [{} as Element],
        deletedAll: false,
        parents: new Set(['root', 'child']),
        hasMemoCache: false,
        wasFiberRenderMount: false,
      },
    ],
    timing: {
      kind: 'dropped-frames',
      renderTime: 18,
      otherTime: 24,
    },
    memory: null,
    ...overrides,
  }) as CollapsedDroppedFrame['events'][number];

describe('collapsed FPS drop group export', () => {
  it('builds serializable group payload with aggregates', () => {
    const item: CollapsedDroppedFrame = {
      kind: 'collapsed-frame-drops',
      timestamp: 200,
      events: [
        createEvent({ id: 'a', timestamp: 100, fps: 31 }),
        createEvent({ id: 'b', timestamp: 180, fps: 27 }),
      ],
    };

    const payload = buildCollapsedDroppedFrameGroupExport(item);

    expect(payload.kind).toBe('fps-drop-group-export');
    expect(payload.summary.eventCount).toBe(2);
    expect(payload.summary.timestampRange).toEqual({
      start: 100,
      end: 180,
      spanMs: 80,
    });
    expect(payload.summary.fps).toEqual({
      min: 27,
      max: 31,
      average: 29,
    });
    expect(payload.summary.timing.measurementDurationMs).toMatchObject({
      min: 24,
      max: 24,
      average: 24,
      total: 48,
    });
    expect(payload.events[0]).not.toHaveProperty('memory');
    expect(payload.events[0].groupedFiberRenders[0]).not.toHaveProperty(
      'elements',
    );
    expect(payload.events[0].groupedFiberRenders[0]).not.toHaveProperty(
      'parents',
    );
    expect(payload.aggregatedGroupedFiberEvidence).toHaveLength(2);
    expect(payload.aggregatedGroupedFiberEvidence[0]).toMatchObject({
      name: 'Button',
      appearanceCount: 2,
      totalTime: 24,
    });
  });

  it('serializes to json text', () => {
    const item: CollapsedDroppedFrame = {
      kind: 'collapsed-frame-drops',
      timestamp: 100,
      events: [createEvent({ id: 'a', timestamp: 100, fps: 30 })],
    };

    const text = serializeCollapsedDroppedFrameGroupExport(item);

    expect(text).toContain('fps-drop-group-export');
    expect(text).toContain('measurementDurationMs is coarse');
    expect(() => JSON.parse(text)).not.toThrow();
  });
});
