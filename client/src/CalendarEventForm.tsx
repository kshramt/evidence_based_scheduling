import * as immer from "immer";
import * as React from "react";

import { DAY, HOUR, MINUTE } from "src/consts";
import * as consts from "src/consts";
import * as intervals from "src/intervals";
import * as times from "src/times";
import * as types from "src/types";

const getLimitType = (limit: intervals.TLimit) => {
  if (limit === null) {
    return "None";
  } else if (times.tTime(limit)) {
    return "Until";
  } else {
    return "Count";
  }
};

const LocalTimeField = ({
  t,
  setT,
  label,
  valid,
  setValid,
}: {
  t: times.TTime;
  setT: (t: times.TTime) => void;
  label: string;
  valid: boolean;
  setValid: (valid: boolean) => void;
}) => {
  const handleTimeChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const time = times.parseFloatingTimeOfLocalString(e.currentTarget.value);
      setValid(time !== null);
      if (time === null) return;
      setT(times.tTzTime(t) ? times.getTzTimeOfFloatingTime(time) : time);
    },
    [t, setT, setValid],
  );
  const handleTzChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (times.tTzTime(t)) {
        if (!e.target.checked) {
          setT(times.getFloatingTimeOfTzTime(t));
        }
      } else {
        if (e.target.checked) {
          setT(times.getTzTimeOfFloatingTime(t));
        }
      }
    },
    [t, setT],
  );

  return (
    <div className="grid min-w-0 gap-1">
      <label className="grid min-w-0 gap-1">
        {label}
        <input
          type="datetime-local"
          className="w-full min-w-0 box-border"
          aria-invalid={!valid}
          value={
            valid ? times.getLocalStringOfTzTime(times.ensureTzTime(t)) : ""
          }
          onChange={handleTimeChange}
        />
      </label>
      <label className="flex items-center gap-1 text-sm">
        <input
          type="checkbox"
          aria-label={`Use timezone for ${label.toLowerCase()}`}
          disabled={!valid}
          checked={times.tTzTime(t)}
          onChange={handleTzChange}
        />
        Use timezone
      </label>
    </div>
  );
};

const positiveInteger = (value: number) =>
  Number.isSafeInteger(value) && value > 0 ? value : null;

const CalendarEventForm = (props: {
  event?: types.TEvent;
  onSubmit: (event: types.TEvent) => void;
  onDelete: () => void;
}) => {
  const [open, setOpen] = React.useState(false);
  const handleSubmit = React.useMemo(() => {
    const onSubmit = props.onSubmit;
    return (event: types.TEvent) => {
      onSubmit(event);
      setOpen(false);
    };
  }, [props.onSubmit]);
  const handleOpen = React.useCallback(() => {
    setOpen(true);
  }, [setOpen]);
  if (open || props.event === undefined) {
    return (
      <CalendarEventFormImpl event={props.event} onSubmit={handleSubmit} />
    );
  }
  const start = times.ensureFloatingTime(props.event.interval_set.start);
  const end = times.ensureFloatingTime(props.event.interval_set.end);
  const duration = (end.f - start.f) / MINUTE;
  const delta = props.event.interval_set.delta / HOUR;
  return (
    <div>
      <button onClick={handleOpen}>
        {times.getLocalStringOfFloatingTime(start)} + {duration} min / {delta} h
      </button>
      <button onClick={props.onDelete}>{consts.DELETE_MARK}</button>
    </div>
  );
};

const CalendarEventFormImpl = (props: {
  event?: undefined | types.TEvent;
  onSubmit: (event: types.TEvent) => void;
}) => {
  const today = React.useMemo(() => {
    return { f: Math.floor(times.getFloatingNow().f / DAY) * DAY };
  }, []);
  const tomorrow = React.useMemo(() => {
    return { f: today.f + DAY };
  }, [today]);
  const [start, setStart] = React.useState<times.TTime>(
    props.event?.interval_set.start ?? today,
  );
  const [startValid, setStartValid] = React.useState(true);
  const [untilValid, setUntilValid] = React.useState(true);
  const numberId = React.useId();
  const [durationInput, setDurationInput] = React.useState(
    props.event
      ? String(
          (times.ensureTzTime(props.event.interval_set.end) -
            times.ensureTzTime(props.event.interval_set.start)) /
            MINUTE,
        )
      : String(DAY / MINUTE),
  );
  const [deltaInput, setDeltaInput] = React.useState(
    String((props.event?.interval_set.delta ?? DAY) / HOUR),
  );
  const duration = positiveInteger(Math.round(Number(durationInput) * MINUTE));
  const delta = positiveInteger(Math.round(Number(deltaInput) * HOUR));

  const [limit, setLimit] = React.useState<intervals.TLimit>(
    props.event === undefined ? { c: 1 } : props.event.interval_set.limit,
  );
  const [countInput, setCountInput] = React.useState(
    limit !== null && !times.tTime(limit) ? String(limit.c) : "1",
  );
  const count = positiveInteger(Number(countInput));
  const countRequired = getLimitType(limit) === "Count";
  const countInvalid = countRequired && count === null;
  const canSubmit =
    startValid &&
    untilValid &&
    duration !== null &&
    delta !== null &&
    !countInvalid;

  const handleLimitTypeChange = React.useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      setUntilValid(true);
      if (e.target.value === "Count") {
        setCountInput("1");
        setLimit({ c: 1 });
      } else if (e.target.value === "Until") {
        setLimit(tomorrow);
      } else {
        setLimit(null);
      }
    },
    [tomorrow],
  );

  const handleSubmit = React.useCallback(
    (e: React.SyntheticEvent<HTMLFormElement>) => {
      const propsEvent = props.event;
      const propsOnSubmit = props.onSubmit;
      e.preventDefault();
      if (!canSubmit || duration === null || delta === null) return;
      const savedLimit = countRequired && count !== null ? { c: count } : limit;
      const end = times.tTzTime(start)
        ? start + duration
        : { f: start.f + duration };
      const event: types.TEvent =
        propsEvent === undefined
          ? {
              interval_set: {
                start,
                end,
                delta,
                limit: savedLimit,
              },
              status: [times.getTzNow()],
            }
          : immer.produce(propsEvent, (draft) => {
              draft.interval_set.start = start;
              draft.interval_set.end = end;
              draft.interval_set.delta = delta;
              draft.interval_set.limit = savedLimit;
            });
      propsOnSubmit(event);
    },
    [
      start,
      duration,
      props.event,
      props.onSubmit,
      delta,
      limit,
      canSubmit,
      countRequired,
      count,
    ],
  );

  return (
    <form noValidate onSubmit={handleSubmit} className="grid min-w-0 gap-2">
      <LocalTimeField
        label="Event start"
        t={start}
        setT={setStart}
        valid={startValid}
        setValid={setStartValid}
      />
      <div className="grid grid-cols-2 gap-2">
        <div className="min-w-0">
          <label className="grid gap-1">
            Duration (minutes)
            <input
              type="number"
              step="any"
              className="w-full min-w-0 box-border"
              aria-invalid={duration === null}
              aria-describedby={
                duration === null ? `${numberId}-duration` : undefined
              }
              value={durationInput}
              onChange={(e) => setDurationInput(e.currentTarget.value)}
            />
          </label>
          {duration === null && (
            <span id={`${numberId}-duration`} className="text-sm">
              Enter a positive duration in minutes.
            </span>
          )}
        </div>
        <div className="min-w-0">
          <label className="grid gap-1">
            Repeat every (hours)
            <input
              type="number"
              step="any"
              className="w-full min-w-0 box-border"
              aria-invalid={delta === null}
              aria-describedby={
                delta === null ? `${numberId}-delta` : undefined
              }
              value={deltaInput}
              onChange={(e) => setDeltaInput(e.currentTarget.value)}
            />
          </label>
          {delta === null && (
            <span id={`${numberId}-delta`} className="text-sm">
              Enter a positive repeat interval in hours.
            </span>
          )}
        </div>
      </div>
      <label className="grid gap-1">
        Repeat limit
        <select value={getLimitType(limit)} onChange={handleLimitTypeChange}>
          <option value="None">None</option>
          <option value="Count">Count</option>
          <option value="Until">Until</option>
        </select>
      </label>
      {limit !== null &&
        (times.tTime(limit) ? (
          <LocalTimeField
            label="Repeat until"
            t={limit}
            setT={setLimit}
            valid={untilValid}
            setValid={setUntilValid}
          />
        ) : (
          <div>
            <label className="grid gap-1">
              Repeat count
              <input
                type="number"
                step={1}
                className="w-full min-w-0 box-border"
                aria-invalid={countInvalid}
                aria-describedby={
                  countInvalid ? `${numberId}-count` : undefined
                }
                value={countInput}
                onChange={(e) => setCountInput(e.currentTarget.value)}
              />
            </label>
            {countInvalid && (
              <span id={`${numberId}-count`} className="text-sm">
                Enter a positive whole number of occurrences.
              </span>
            )}
          </div>
        ))}
      {(!startValid || !untilValid) && (
        <span role="status">
          {startValid
            ? "Enter a valid repeat-until time."
            : "Enter a valid start time."}
        </span>
      )}
      <div>
        <button type="submit" className="btn-icon" disabled={!canSubmit}>
          Set event
        </button>
      </div>
    </form>
  );
};

export default CalendarEventForm;
