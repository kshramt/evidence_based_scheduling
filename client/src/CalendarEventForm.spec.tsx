import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";

import CalendarEventForm from "./CalendarEventForm";
import type { TEvent } from "./types";

test("cleared event dates stay blank and block saving an existing event", () => {
  const start = Date.UTC(2026, 4, 4, 12);
  const onSubmit = vi.fn<(event: TEvent) => void>();
  const event: TEvent = {
    status: [start],
    interval_set: {
      start: { f: start },
      end: { f: start + 60_000 },
      delta: 86_400_000,
      limit: { f: start + 86_400_000 },
    },
  };
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  try {
    flushSync(() =>
      root.render(
        <CalendarEventForm
          event={event}
          onSubmit={onSubmit}
          onDelete={() => {}}
        />,
      ),
    );
    flushSync(() => host.querySelector("button")?.click());
    const startInput = host.querySelector<HTMLInputElement>(
      'input[type="datetime-local"]',
    );
    const untilInput = host.querySelectorAll<HTMLInputElement>(
      'input[type="datetime-local"]',
    )[1];
    const save = host.querySelector<HTMLButtonElement>("button");
    const nativeValue = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    );
    if (!startInput || !untilInput || !save || !nativeValue) {
      throw new Error("Missing event fields");
    }
    const enter = (input: HTMLInputElement, value: string) =>
      flushSync(() => {
        nativeValue.set?.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    const originalStart = startInput.value;
    const originalUntil = untilInput.value;
    expect(startInput.labels?.[0].textContent?.trim()).toBe("Event start");
    expect(untilInput.labels?.[0].textContent?.trim()).toBe("Repeat until");
    expect(
      host.querySelectorAll(
        'input[type="checkbox"][aria-label^="Use timezone for"]',
      ),
    ).toHaveLength(2);
    enter(startInput, "");
    expect(startInput.value).toBe("");
    expect(save.disabled).toBe(true);
    save.click();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(event.interval_set.start).toEqual({ f: start });

    enter(untilInput, "");
    enter(startInput, originalStart);
    expect(untilInput.value).toBe("");
    expect(save.disabled).toBe(true);
    enter(untilInput, originalUntil);
    expect(save.disabled).toBe(false);
    flushSync(() => save.click());
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith(event);
  } finally {
    root.unmount();
    host.remove();
  }
});

test("invalid event numbers block submission and fractional durations are preserved", () => {
  const submit = vi.fn<(event: TEvent) => void>();
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  try {
    flushSync(() =>
      root.render(<CalendarEventForm onSubmit={submit} onDelete={() => {}} />),
    );
    const form = host.querySelector("form");
    const save = host.querySelector<HTMLButtonElement>('button[type="submit"]');
    const [duration, delta, count] = host.querySelectorAll<HTMLInputElement>(
      'input[type="number"]',
    );
    const nativeValue = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    );
    if (!form || !save || !duration || !delta || !count || !nativeValue) {
      throw new Error("Missing event number fields");
    }
    const enter = (input: HTMLInputElement, value: string) =>
      flushSync(() => {
        nativeValue.set?.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    enter(duration, "");
    enter(delta, "0");
    enter(count, "1.5");
    expect(duration.value).toBe("");
    expect(count.value).toBe("1.5");
    expect(host.querySelectorAll('[aria-invalid="true"]')).toHaveLength(3);
    expect(save.disabled).toBe(true);
    flushSync(() => form.requestSubmit());
    expect(submit).not.toHaveBeenCalled();
    enter(duration, "1.5");
    enter(delta, "0.5");
    enter(count, "2");
    expect(save.disabled).toBe(false);
    flushSync(() => form.requestSubmit());
    expect(submit).toHaveBeenCalledOnce();
    const { interval_set: interval } = submit.mock.calls[0][0];
    expect(interval.delta).toBe(1_800_000);
    expect(interval.limit).toEqual({ c: 2 });
    if (typeof interval.end !== "object" || typeof interval.start !== "object")
      throw new Error("Expected floating times");
    expect(interval.end.f - interval.start.f).toBe(90_000);
  } finally {
    root.unmount();
    host.remove();
  }
});
