import * as types from "src/types";
import * as utils from "src/utils";

export const TaskTreeButton = ({
  nodeId,
  className,
  maxLength,
  openTask,
}: {
  nodeId: types.TNodeId;
  className?: string;
  maxLength: number;
  openTask?: () => void;
}) => {
  const text = utils.assertV(
    types.useSelector((state) => state.swapped_caches.text?.[nodeId]),
  );
  const toTree = utils.useToTree(nodeId);
  const label = text.trim() || nodeId;
  return (
    <button
      type="button"
      aria-label={`Open task ${label}`}
      title={label}
      className={utils.join(
        "cursor-pointer border-none bg-transparent p-0 text-left text-inherit",
        className,
      )}
      onClick={openTask ?? toTree}
    >
      {label.slice(0, maxLength)}
    </button>
  );
};
