import { configureStore } from "@reduxjs/toolkit";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { expect, test } from "vitest";

import { parseTocAction } from "src/actions";
import { emptyStateOf } from "src/ops";
import type { TState } from "src/types";
import TocForm from ".";

test("the outline editor gives a line-specific error and keeps the draft", () => {
  const state = emptyStateOf();
  const imported: string[] = [];
  const store = configureStore({
    reducer: (current: TState = state, action): TState => {
      if (parseTocAction.match(action)) imported.push(action.payload.text);
      return current;
    },
  });
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  try {
    flushSync(() =>
      root.render(
        <Provider store={store}>
          <TocForm nodeId={state.data.root} />
        </Provider>,
      ),
    );
    const toggle = host.querySelector(
      'button[aria-label="Import task outline"]',
    );
    const input = host.querySelector("textarea");
    const save = [...host.querySelectorAll("button")].find(
      (button) => button.textContent === "Create tasks",
    );
    if (!(toggle instanceof HTMLButtonElement) || !input || !save)
      throw new Error("Expected outline fields");
    flushSync(() => toggle.click());
    expect(host.querySelector("pre")?.textContent).toContain(
      "0.5 Check references",
    );
    const enter = (value: string) =>
      flushSync(() => {
        const valueProperty = Object.getOwnPropertyDescriptor(
          HTMLTextAreaElement.prototype,
          "value",
        );
        valueProperty?.set?.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    enter("1 Draft\n  2 Skipped a level");
    flushSync(() => save.click());
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      "Line 2",
    );
    expect(input.value).toBe("1 Draft\n  2 Skipped a level");
    expect(document.activeElement).toBe(input);
    expect(imported).toEqual([]);
    enter("1 Draft\n 2 Review");
    expect(host.querySelector('[role="alert"]')).toBeNull();
    flushSync(() => save.click());
    expect(imported).toEqual(["1 Draft\n 2 Review"]);
  } finally {
    root.unmount();
    host.remove();
  }
});
