import { configureStore } from "@reduxjs/toolkit";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { expect, test } from "vitest";

import { show_path_to_selected_node } from "./actions";
import { emptyStateOf } from "./ops";
import { TaskTreeButton } from "./TaskTreeButton";
import type { TNodeId, TState } from "./types";

test("the task link is a native button and opens its task in the tree", async () => {
  const initial = emptyStateOf();
  const id = initial.data.root;
  const state = {
    ...initial,
    swapped_caches: {
      ...initial.swapped_caches,
      text: { [id]: "Long task name" },
    },
  };
  const opened: TNodeId[] = [];
  const store = configureStore({
    reducer: (current: TState = state, action): TState => {
      if (show_path_to_selected_node.match(action)) opened.push(action.payload);
      return current;
    },
  });
  const host = document.body.appendChild(document.createElement("div"));
  const target = document.body.appendChild(document.createElement("textarea"));
  target.id = `t-${id}`;
  const root = createRoot(host);
  try {
    flushSync(() =>
      root.render(
        <Provider store={store}>
          <TaskTreeButton nodeId={id} maxLength={4} />
        </Provider>,
      ),
    );
    const button = host.querySelector("button");
    if (!button) throw new Error("Expected native task button");
    expect(button.textContent).toBe("Long");
    expect(button.getAttribute("aria-label")).toBe("Open task Long task name");
    button.focus();
    expect(document.activeElement).toBe(button);
    button.click();
    expect(opened).toEqual([id]);
    await expect.poll(() => document.activeElement).toBe(target);

    let detailsOpened = false;
    flushSync(() =>
      root.render(
        <Provider store={store}>
          <TaskTreeButton
            nodeId={id}
            maxLength={4}
            openTask={() => {
              detailsOpened = true;
            }}
          />
        </Provider>,
      ),
    );
    host.querySelector("button")?.click();
    expect(detailsOpened).toBe(true);
    expect(opened).toEqual([id]);
  } finally {
    root.unmount();
    host.remove();
    target.remove();
  }
});
