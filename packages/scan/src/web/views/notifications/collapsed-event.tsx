import { useEffect, useRef, useState } from 'preact/hooks';
import {
  DroppedFramesEvent,
  GroupedFiberRender,
  getComponentName,
  getEventSeverity,
  InteractionEvent,
} from './data';
import { SlowdownHistoryItem } from './slowdown-history';
import { ChevronRight } from './icons';
import { cn } from '~web/utils/helpers';

export type CollapsedDroppedFrame = {
  kind: 'collapsed-frame-drops';
  events: Array<DroppedFramesEvent>;
  timestamp: number;
};

type CollapsedKeyboardInput = {
  kind: 'collapsed-keyboard';
  events: Array<InteractionEvent>;
  timestamp: number;
};

type CleanGroupedFiberRender = {
  id: string;
  name: string;
  count: number;
  totalTime: number;
  changes: GroupedFiberRender['changes'];
};

type CleanDroppedFrameEvent = {
  id: string;
  timestamp: number;
  fps: number;
  timing: {
    kind: 'dropped-frames';
    renderTime: number;
    measurementDurationMs: number;
  };
  groupedFiberRenders: Array<CleanGroupedFiberRender>;
};

type GroupedFiberAggregate = CleanGroupedFiberRender & {
  appearanceCount: number;
  firstSeenTimestamp: number;
  lastSeenTimestamp: number;
};

export type CollapsedDroppedFrameGroupExport = {
  kind: 'fps-drop-group-export';
  version: 1;
  notes: {
    timing:
      | 'measurementDurationMs is coarse and may overlap with other browser work';
  };
  summary: {
    eventCount: number;
    timestampRange: {
      start: number;
      end: number;
      spanMs: number;
    };
    fps: {
      min: number;
      max: number;
      average: number;
    };
    timing: {
      renderTimeMs: {
        min: number;
        max: number;
        average: number;
        total: number;
      };
      measurementDurationMs: {
        min: number;
        max: number;
        average: number;
        total: number;
      };
    };
  };
  events: Array<CleanDroppedFrameEvent>;
  aggregatedGroupedFiberEvidence: Array<GroupedFiberAggregate>;
};

const getAverage = (values: Array<number>) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

const getStats = (values: Array<number>) => ({
  min: Math.min(...values),
  max: Math.max(...values),
  average: getAverage(values),
  total: values.reduce((sum, value) => sum + value, 0),
});

const cleanGroupedFiberRender = (
  fiberRender: DroppedFramesEvent['groupedFiberRenders'][number],
): CleanGroupedFiberRender => ({
  id: fiberRender.id,
  name: fiberRender.name,
  count: fiberRender.count,
  totalTime: fiberRender.totalTime,
  changes: {
    props: fiberRender.changes.props.map((change) => ({
      name: change.name,
      count: change.count,
    })),
    state: fiberRender.changes.state.map((change) => ({
      index: change.index,
      count: change.count,
    })),
    context: fiberRender.changes.context.map((change) => ({
      name: change.name,
      count: change.count,
    })),
  },
});

const sortCleanGroupedFiberRender = (
  fiberRender: CleanGroupedFiberRender,
) => ({
  ...fiberRender,
  changes: {
    props: [...fiberRender.changes.props].toSorted((a, b) =>
      a.name.localeCompare(b.name),
    ),
    state: [...fiberRender.changes.state].toSorted((a, b) => a.index - b.index),
    context: [...fiberRender.changes.context].toSorted((a, b) =>
      a.name.localeCompare(b.name),
    ),
  },
});

const aggregateGroupedFiberEvidence = (
  events: Array<DroppedFramesEvent>,
): Array<GroupedFiberAggregate> => {
  const groupedFibers = new Map<string, GroupedFiberAggregate>();

  events.forEach((event) => {
    event.groupedFiberRenders.forEach((fiberRender) => {
      const aggregateKey = fiberRender.name;
      const existing = groupedFibers.get(aggregateKey);
      if (!existing) {
        groupedFibers.set(aggregateKey, {
          ...cleanGroupedFiberRender(fiberRender),
          appearanceCount: 1,
          firstSeenTimestamp: event.timestamp,
          lastSeenTimestamp: event.timestamp,
        });
        return;
      }

      existing.appearanceCount += 1;
      existing.count += fiberRender.count;
      existing.totalTime += fiberRender.totalTime;
      existing.firstSeenTimestamp = Math.min(
        existing.firstSeenTimestamp,
        event.timestamp,
      );
      existing.lastSeenTimestamp = Math.max(
        existing.lastSeenTimestamp,
        event.timestamp,
      );

      fiberRender.changes.props.forEach((change) => {
        const existingChange = existing.changes.props.find(
          (item) => item.name === change.name,
        );
        if (existingChange) {
          existingChange.count += change.count;
          return;
        }
        existing.changes.props.push({
          name: change.name,
          count: change.count,
        });
      });

      fiberRender.changes.state.forEach((change) => {
        const existingChange = existing.changes.state.find(
          (item) => item.index === change.index,
        );
        if (existingChange) {
          existingChange.count += change.count;
          return;
        }
        existing.changes.state.push({
          index: change.index,
          count: change.count,
        });
      });

      fiberRender.changes.context.forEach((change) => {
        const existingChange = existing.changes.context.find(
          (item) => item.name === change.name,
        );
        if (existingChange) {
          existingChange.count += change.count;
          return;
        }
        existing.changes.context.push({
          name: change.name,
          count: change.count,
        });
      });
    });
  });

  return [...groupedFibers.values()]
    .map(sortCleanGroupedFiberRender)
    .toSorted((a, b) => b.totalTime - a.totalTime);
};

export const buildCollapsedDroppedFrameGroupExport = (
  item: CollapsedDroppedFrame,
): CollapsedDroppedFrameGroupExport => {
  const events = item.events.toSorted((a, b) => a.timestamp - b.timestamp);
  const timestamps = events.map((event) => event.timestamp);
  const fpsValues = events.map((event) => event.fps);
  const renderTimes = events.map((event) => event.timing.renderTime);
  const measurementDurations = events.map((event) => event.timing.otherTime);

  return {
    kind: 'fps-drop-group-export',
    version: 1,
    notes: {
      timing:
        'measurementDurationMs is coarse and may overlap with other browser work',
    },
    summary: {
      eventCount: events.length,
      timestampRange: {
        start: timestamps[0],
        end: timestamps.at(-1) ?? timestamps[0],
        spanMs: (timestamps.at(-1) ?? timestamps[0]) - timestamps[0],
      },
      fps: {
        min: Math.min(...fpsValues),
        max: Math.max(...fpsValues),
        average: getAverage(fpsValues),
      },
      timing: {
        renderTimeMs: getStats(renderTimes),
        measurementDurationMs: getStats(measurementDurations),
      },
    },
    events: events.map((event) => ({
      id: event.id,
      timestamp: event.timestamp,
      fps: event.fps,
      timing: {
        kind: 'dropped-frames',
        renderTime: event.timing.renderTime,
        measurementDurationMs: event.timing.otherTime,
      },
      groupedFiberRenders: event.groupedFiberRenders
        .map(cleanGroupedFiberRender)
        .map(sortCleanGroupedFiberRender)
        .toSorted((a, b) => b.totalTime - a.totalTime),
    })),
    aggregatedGroupedFiberEvidence: aggregateGroupedFiberEvidence(events),
  };
};

export const serializeCollapsedDroppedFrameGroupExport = (
  item: CollapsedDroppedFrame,
) => JSON.stringify(buildCollapsedDroppedFrameGroupExport(item), null, 2);

const CopyGroupButton = ({ item }: { item: CollapsedDroppedFrame }) => {
  const [copying, setCopying] = useState(false);

  return (
    <button
      type="button"
      aria-label="Copy FPS drop group raw data"
      title="Copy FPS drop group raw data"
      onClick={async (event) => {
        event.preventDefault();
        event.stopPropagation();
        await navigator.clipboard.writeText(
          serializeCollapsedDroppedFrameGroupExport(item),
        );
        setCopying(true);
        setTimeout(() => setCopying(false), 1000);
      }}
      className={cn([
        'shrink-0 px-2 py-1.5 text-[10px] font-semibold rounded-sm border border-[#27272A] bg-[#18181B] text-[#A1A1AA] hover:text-white hover:bg-[#202024] transition-colors',
        copying && 'text-white border-purple-500 bg-purple-500/20',
      ])}
    >
      {copying ? 'Copied!' : 'Copy raw'}
    </button>
  );
};
const useNestedFlash = ({
  flashingItemsCount,
  totalEvents,
}: {
  totalEvents: number; // this breaks if you have constant 1 item flashing, but the actual item is different over time (it's fine for now)
  flashingItemsCount: number;
}) => {
  const [newFlash, setNewFlash] = useState(false);
  const flashedFor = useRef(0);
  const lastFlashTime = useRef<number>(0);

  // oxlint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (flashedFor.current >= totalEvents) {
      return;
    }

    const now = Date.now();
    const debounceTime = 250;
    const timeSinceLastFlash = now - lastFlashTime.current;

    if (timeSinceLastFlash >= debounceTime) {
      setNewFlash(false);
      const timeout = setTimeout(() => {
        flashedFor.current = totalEvents;
        lastFlashTime.current = Date.now();
        setNewFlash(true);
        // horrible, don't look at this, move along
        setTimeout(() => {
          setNewFlash(false);
        }, 2000);
      }, 50);
      return () => clearTimeout(timeout);
    } else {
      const delayNeeded = debounceTime - timeSinceLastFlash;
      const timeout = setTimeout(() => {
        setNewFlash(false);
        setTimeout(() => {
          flashedFor.current = totalEvents;
          lastFlashTime.current = Date.now();
          setNewFlash(true);
          // horrible, don't look at this, move along
          setTimeout(() => {
            setNewFlash(false);
          }, 2000);
        }, 50);
      }, delayNeeded);
      return () => clearTimeout(timeout);
    }
  }, [flashingItemsCount]);

  return newFlash;
};

export const CollapsedItem = ({
  item,
  shouldFlash,
}: {
  item: CollapsedDroppedFrame | CollapsedKeyboardInput;
  shouldFlash: (id: string) => boolean;
}) => {
  const [expanded, setExpanded] = useState(false);

  const severity = item.events.map(getEventSeverity).reduce((prev, curr) => {
    switch (curr) {
      case 'high': {
        return 'high';
      }
      case 'needs-improvement': {
        return prev === 'high' ? 'high' : 'needs-improvement';
      }
      case 'low': {
        return prev;
      }
    }
  }, 'low');
  const flashingItemsCount = item.events.reduce(
    (prev, curr) => (shouldFlash(curr.id) ? prev + 1 : prev),
    0,
  );

  const shouldFlashAgain = useNestedFlash({
    flashingItemsCount,
    totalEvents: item.events.length,
  });

  return (
    <div className={cn(['flex flex-col gap-y-0.5'])}>
      <div className="flex items-stretch gap-x-1">
        <button
          type="button"
          onClick={() => setExpanded((expanded) => !expanded)}
          className={cn([
            'flex-1 pl-2 py-1.5 text-sm flex items-center rounded-sm hover:bg-[#18181B] relative overflow-hidden min-w-0',
            shouldFlashAgain &&
              !expanded &&
              'after:absolute after:inset-0 after:bg-purple-500/30 after:animate-[fadeOut_1s_ease-out_forwards]',
          ])}
        >
          <div
            className={cn([
              'w-4/5 flex items-center justify-start h-full text-xs truncate gap-x-1.5 min-w-0',
            ])}
          >
            <span className={cn(['min-w-fit'])}>
              <ChevronRight
                key={`chevron-${item.timestamp}`}
                className={cn([
                  'text-[#A1A1AA] transition-transform',
                  expanded ? 'rotate-90' : '',
                ])}
                size={14}
              />
            </span>

            <span className={cn(['text-xs'])}>
              {item.kind === 'collapsed-frame-drops'
                ? 'FPS Drops'
                : getComponentName(item.events.at(0)?.componentPath ?? [])}
            </span>
          </div>
          <div
            className={cn(['ml-auto min-w-fit flex justify-end items-center'])}
          >
            <div
              style={{
                lineHeight: '10px',
              }}
              className={cn([
                'w-fit flex items-center text-[10px] justify-center h-full text-white px-1 py-1 rounded-sm font-semibold',
                severity === 'low' && 'bg-green-500/60',
                severity === 'needs-improvement' && 'bg-[#b77116] text-[10px]',
                severity === 'high' && 'bg-[#b94040]',
              ])}
            >
              x{item.events.length}
            </div>
          </div>
        </button>
        {item.kind === 'collapsed-frame-drops' && <CopyGroupButton item={item} />}
      </div>
      {expanded && (
        <IndentedContent>
          {item.events
            .toSorted((a, b) => b.timestamp - a.timestamp)
            .map((event) => (
              <SlowdownHistoryItem
                key={event.id}
                event={event}
                shouldFlash={shouldFlash(event.id)}
              />
            ))}
        </IndentedContent>
      )}
    </div>
  );
};

const IndentedContent = ({
  children,
}: { children: JSX.Element | JSX.Element[] }) => (
  <div className="relative pl-6 flex flex-col gap-y-1">
    <div className="absolute left-3 top-0 bottom-0 w-px bg-[#27272A]" />
    {children}
  </div>
);
