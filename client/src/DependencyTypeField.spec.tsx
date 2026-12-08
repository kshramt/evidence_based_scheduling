import * as Jotai from "jotai";
import { configureStore } from "@reduxjs/toolkit";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import EdgeRow from "src/EdgeRow";
import { DependencyEditor } from "src/ShowDetailsButton/DependencyEditor";
import { add_action, add_edges_action } from "src/actions";
import { BiGramPredictor, TriGramPredictor } from "src/next_action_predictor";
import { emptyStateOf, keys_of } from "src/ops";
import { getRootReducer } from "src/reducers";
import type { TNodeId } from "src/types";

test("dependency radios edit each edge independently with pointer and keyboard", async () => {
  const initial = emptyStateOf();
  const reduce = getRootReducer(
    initial,
    new BiGramPredictor<TNodeId>(0.9),
    new TriGramPredictor<TNodeId>(0.9),
    10,
  );
  const add = add_action({ node_id: initial.data.root, show_mobile: false });
  const tasks = reduce(reduce(reduce(initial, add), add), add);
  const [parent, first, second] = keys_of(tasks.data.queue);
  const state = reduce(
    tasks,
    add_edges_action([
      { p: parent, c: first, t: "weak" },
      { p: parent, c: second, t: "weak" },
    ]),
  );
  const firstEdge = keys_of(state.data.nodes[first].parents).find(
    (id) => state.data.edges[id].p === parent,
  );
  const secondEdge = keys_of(state.data.nodes[second].parents).find(
    (id) => state.data.edges[id].p === parent,
  );
  if (!firstEdge || !secondEdge) throw new Error("Expected dependency edges");
  const store = configureStore({ reducer: reduce, preloadedState: state });
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  try {
    flushSync(() =>
      root.render(
        <Provider store={store}>
          <Jotai.Provider>
            <DependencyEditor nodeId={parent} />
            <table>
              <tbody>
                <EdgeRow edge_id={firstEdge} target="p" />
                <EdgeRow edge_id={secondEdge} target="c" />
              </tbody>
            </table>
          </Jotai.Provider>
        </Provider>,
      ),
    );
    expect(host.querySelector("select")).toBeNull();
    const groups = [...host.querySelectorAll("fieldset")];
    expect(groups).toHaveLength(3);
    expect(
      groups.every(
        (group) =>
          group.querySelector("legend")?.textContent === "Dependency type",
      ),
    ).toBe(true);
    const radios = groups.map((group) => [
      ...group.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
    ]);
    expect(radios.map((group) => group.map((input) => input.value))).toEqual([
      ["weak", "strong"],
      ["weak", "strong"],
      ["weak", "strong"],
    ]);
    expect(new Set(radios.map((group) => group[0].name)).size).toBe(3);
    expect(radios.every((group) => group[0].name === group[1].name)).toBe(true);
    const [form, firstRow, secondRow] = radios;
    flushSync(() => firstRow[1].click());
    expect(store.getState().data.edges[firstEdge].t).toBe("strong");
    expect(firstRow[1].checked).toBe(true);
    expect(form[0].checked && secondRow[0].checked).toBe(true);
    secondRow[0].focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(store.getState().data.edges[secondEdge].t).toBe("strong");
    expect(secondRow[1].checked).toBe(true);
    expect(document.activeElement).toBe(secondRow[1]);
    await userEvent.keyboard("{ArrowLeft}");
    expect(store.getState().data.edges[secondEdge].t).toBe("weak");
    expect(secondRow[0].checked).toBe(true);
    await userEvent.tab();
    expect(document.activeElement).toBe(
      host.querySelectorAll('input[type="checkbox"]')[1],
    );
    expect(firstRow[1].checked && form[0].checked).toBe(true);
  } finally {
    root.unmount();
    host.remove();
  }
});
