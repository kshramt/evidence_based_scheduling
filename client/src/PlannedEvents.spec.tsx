import { configureStore } from "@reduxjs/toolkit";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { expect, test } from "vitest";

import { updateEventAction } from "./actions";
import { emptyStateOf } from "./ops";
import PlannedEvents from "./PlannedEvents";
import type { TEvent, TState } from "./types";

test.each([0, 1, 2])(
  "updates the displayed event with event %i removed",
  (removed) => {
    const base = emptyStateOf();
    const nodeId = base.data.root;
    const start = Date.UTC(2026, 11, 5, 8, 30);
    const events: TEvent[] = Array.from({ length: 3 }, (_, i) => ({
      interval_set: {
        start: { f: start + i * 86_400_000 },
        end: { f: start + i * 86_400_000 + 60_000 },
        delta: 86_400_000,
        limit: { c: 1 },
      },
      status: i === removed ? [start, start + 1] : [start],
    }));
    const state: TState = {
      ...base,
      swapped_nodes: { ...base.swapped_nodes, events: { [nodeId]: events } },
    };
    const updates: number[] = [];
    const store = configureStore({
      reducer: (current: TState = state, action): TState => {
        if (updateEventAction.match(action)) updates.push(action.payload.i);
        return current;
      },
    });
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const click = (label: string) => {
      const button = [...host.querySelectorAll("button")].find(
        (item) => item.textContent?.includes(label),
      );
      if (!button) throw new Error(`Expected ${label}`);
      flushSync(() => button.click());
    };
    try {
      flushSync(() =>
        root.render(
          <Provider store={store}>
            <PlannedEvents nodeId={nodeId} />
          </Provider>,
        ),
      );
      for (const index of [2, 1, 0].filter((i) => i !== removed)) {
        const label = `2026-12-0${5 + index}T08:30`;
        click(label);
        const saves = [...host.querySelectorAll("button")].filter(
          (item) => item.textContent?.trim() === "Set event",
        );
        expect(saves).toHaveLength(2);
        flushSync(() => saves[1].click());
      }
      click("close");
      expect(updates).toEqual(
        removed === 2 ? [1, 0, 1] : removed === 1 ? [2, 0, 2] : [2, 1, 2],
      );
    } finally {
      root.unmount();
      host.remove();
    }
  },
);
