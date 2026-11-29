import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { expect, test } from "vitest";

import { TaskPrediction } from "./TaskPrediction";

test("the overview labels all seven forecast values and the estimate total", () => {
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  try {
    flushSync(() =>
      root.render(
        <TaskPrediction
          leafEstimateSum={0}
          percentiles={[0, 1, 2, 3, 4, 5, 6]}
        />,
      ),
    );
    expect(
      [...host.querySelectorAll("dt")].map((el) => el.textContent),
    ).toEqual([
      "Leaf estimate total",
      "Min",
      "P10",
      "P33",
      "P50",
      "P67",
      "P90",
      "Max",
    ]);
    expect(
      [...host.querySelectorAll("dd")].map((el) => el.textContent),
    ).toEqual(["0 h", "0 h", "1 h", "2 h", "3 h", "4 h", "5 h", "6 h"]);
    flushSync(() =>
      root.render(<TaskPrediction leafEstimateSum={-1} percentiles={[]} />),
    );
    expect(host.querySelector("dl")).toBeNull();
  } finally {
    root.unmount();
    host.remove();
  }
});
