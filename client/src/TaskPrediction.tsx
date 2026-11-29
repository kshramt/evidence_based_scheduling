import type { TCaches, TNodeId } from "./types";
import * as utils from "./utils";

const quantileLabels = [
  "Min",
  "P10",
  "P33",
  "P50",
  "P67",
  "P90",
  "Max",
] as const;

export const TaskPrediction = ({
  leafEstimateSum,
  percentiles,
}: {
  leafEstimateSum: number;
  percentiles: TCaches[TNodeId]["percentiles"];
}) => {
  if (leafEstimateSum < 0 && percentiles.length === 0) return null;
  return (
    <dl
      aria-label="Task time prediction"
      className="m-0 flex flex-wrap gap-x-3 gap-y-0.5 text-sm"
    >
      {leafEstimateSum >= 0 && (
        <div className="mr-1 flex items-baseline gap-1">
          <dt className="font-semibold">Leaf estimate total</dt>
          <dd className="m-0 tabular-nums">
            {utils.digits1(leafEstimateSum)} h
          </dd>
        </div>
      )}
      {percentiles.map((value, index) => (
        <div key={quantileLabels[index]} className="flex items-baseline gap-1">
          <dt className="font-medium">{quantileLabels[index]}</dt>
          <dd className="m-0 tabular-nums">{utils.digits1(value)} h</dd>
        </div>
      ))}
    </dl>
  );
};
