import { useId } from "react";

import { edgeTypeValues, type TEdgeType } from "src/types";

export const DependencyTypeField = ({
  value,
  onChange,
  showLabel = false,
}: {
  value: TEdgeType;
  onChange: (value: TEdgeType) => void;
  showLabel?: boolean;
}) => {
  const name = useId();
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className={showLabel ? "p-0" : "sr-only"}>Dependency type</legend>
      <div className="flex flex-wrap gap-2">
        {edgeTypeValues.map((type) => (
          <label key={type} className="flex cursor-pointer items-center gap-1">
            <input
              type="radio"
              name={name}
              value={type}
              checked={value === type}
              onChange={() => onChange(type)}
            />
            {type}
          </label>
        ))}
      </div>
    </fieldset>
  );
};
