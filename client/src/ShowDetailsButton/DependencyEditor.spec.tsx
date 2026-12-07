import * as Jotai from "jotai";
import { configureStore } from "@reduxjs/toolkit";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { expect, test } from "vitest";

import { add_action, add_edges_action } from "src/actions";
import { BiGramPredictor, TriGramPredictor } from "src/next_action_predictor";
import { emptyStateOf, keys_of } from "src/ops";
import { getRootReducer } from "src/reducers";
import type { TEdge, TNodeId, TState } from "src/types";
import { DependencyEditor } from "./DependencyEditor";

test("previews pasted dependencies and blocks invalid targets before confirming the direction", () => {
  const initial = emptyStateOf();
  const rootId = initial.data.root;
  const reduce = getRootReducer(
    initial,
    new BiGramPredictor<TNodeId>(0.9),
    new TriGramPredictor<TNodeId>(0.9),
    10,
  );
  const add = add_action({ node_id: rootId, show_mobile: false });
  const data = reduce(reduce(initial, add), add);
  const [target, other] = keys_of(data.data.queue);
  const state: TState = {
    ...data,
    swapped_caches: {
      ...data.swapped_caches,
      text: { [rootId]: "Root", [target]: "Target", [other]: "Candidate name" },
    },
  };
  const writes: TEdge[][] = [];
  const store = configureStore({
    reducer: (current: TState = state, action): TState => {
      if (add_edges_action.match(action)) writes.push(action.payload);
      return current;
    },
  });
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  try {
    flushSync(() =>
      root.render(
        <Provider store={store}>
          <Jotai.Provider>
            <DependencyEditor nodeId={target} />
          </Jotai.Provider>
        </Provider>,
      ),
    );
    const input = host.querySelector("textarea");
    const [parents, children] = host.querySelectorAll("button");
    const native = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    );
    if (!input || !native || !parents || !children)
      throw new Error("Expected dependency fields");
    const enter = (value: string) =>
      flushSync(() => {
        native.set?.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    enter(`missing ${target} ${other}`);
    expect(host.textContent).toContain("Unknown task IDs missing");
    expect(host.textContent).toContain("A task cannot depend on itself");
    expect(host.textContent).toContain("Candidate name");
    expect(parents.disabled && children.disabled).toBe(true);
    enter(rootId);
    expect(host.textContent).toContain("Already parents");
    expect(parents.disabled && children.disabled).toBe(true);
    enter(`${other}\n${other}`);
    expect(host.textContent).toContain("Repeated IDs are listed once");
    expect(host.querySelectorAll("li")).toHaveLength(1);
    flushSync(() => parents.click());
    expect(writes).toEqual([[{ p: other, c: target, t: "weak" }]]);
    const strong = host.querySelector<HTMLInputElement>(
      'input[type="radio"][value="strong"]',
    );
    if (!strong) throw new Error("Expected strong dependency option");
    flushSync(() => strong.click());
    expect(strong.checked).toBe(true);
    flushSync(() => children.click());
    expect(writes[1]).toEqual([{ p: target, c: other, t: "strong" }]);
    expect(input.value).toBe(`${other}\n${other}`);
  } finally {
    root.unmount();
    host.remove();
  }
});

test.each(["parents", "children"] as const)(
  "adding %s skips existing targets and adds the rest once",
  (direction) => {
    const initial = emptyStateOf();
    const reduce = getRootReducer(
      initial,
      new BiGramPredictor<TNodeId>(0.9),
      new TriGramPredictor<TNodeId>(0.9),
      10,
    );
    const add = add_action({ node_id: initial.data.root, show_mobile: false });
    const tasks = reduce(reduce(reduce(initial, add), add), add);
    const [target, existing, fresh] = keys_of(tasks.data.queue);
    const edge = (id: TNodeId): TEdge =>
      direction === "parents"
        ? { p: id, c: target, t: "weak" }
        : { p: target, c: id, t: "weak" };
    const before = reduce(
      tasks,
      add_edges_action([{ ...edge(existing), t: "strong", hide: true }]),
    );
    const writes: TEdge[][] = [];
    const store = configureStore({
      reducer: (current: TState = before, action): TState => {
        if (add_edges_action.match(action)) writes.push(action.payload);
        return reduce(current, action);
      },
    });
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    try {
      flushSync(() =>
        root.render(
          <Provider store={store}>
            <Jotai.Provider>
              <DependencyEditor nodeId={target} />
            </Jotai.Provider>
          </Provider>,
        ),
      );
      const input = host.querySelector("textarea");
      const button = [...host.querySelectorAll("button")].find(
        (item) => item.textContent === `Add ${direction}`,
      );
      const native = Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        "value",
      );
      if (!input || !native || !button)
        throw new Error("Expected dependency fields");
      const enter = (value: string) =>
        flushSync(() => {
          native.set?.call(input, value);
          input.dispatchEvent(new Event("input", { bubbles: true }));
        });
      enter(existing);
      expect(button.disabled).toBe(true);
      expect(host.textContent).toContain(`skipped when adding ${direction}`);
      enter(`${existing} ${fresh} ${fresh}`);
      expect(button.disabled).toBe(false);
      expect(host.querySelectorAll("li")).toHaveLength(2);
      flushSync(() => button.click());
      expect(writes).toEqual([[edge(fresh)]]);
      expect(Object.values(store.getState().data.edges)).toContainEqual({
        ...edge(existing),
        t: "strong",
        hide: true,
      });
      expect(Object.values(store.getState().data.edges)).toContainEqual(
        edge(fresh),
      );
      expect(button.disabled).toBe(true);
      flushSync(() => button.click());
      expect(writes).toHaveLength(1);
      enter(`${existing} missing`);
      expect(button.disabled).toBe(true);
      enter(`${target} ${fresh}`);
      expect(button.disabled).toBe(true);
    } finally {
      root.unmount();
      host.remove();
    }
  },
);
