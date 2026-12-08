import * as Jotai from "jotai";
import * as React from "react";

import * as actions from "src/actions";
import * as ops from "src/ops";
import * as states from "src/states";
import * as types from "src/types";
import * as utils from "src/utils";

export const DependencyEditor = ({ nodeId }: { nodeId: types.TNodeId }) => {
  const [input, setInput] = Jotai.useAtom(states.nodeIdsState);
  const [edgeType, setEdgeType] = React.useState<types.TEdgeType>("weak");
  const statuses = types.useSelector((state) => state.swapped_nodes.status);
  const parents = types.useSelector(
    (state) => state.swapped_nodes.parents?.[nodeId],
  );
  const children = types.useSelector(
    (state) => state.swapped_nodes.children?.[nodeId],
  );
  const edgeParents = types.useSelector((state) => state.swapped_edges.p);
  const edgeChildren = types.useSelector((state) => state.swapped_edges.c);
  const root = types.useSelector((state) => state.data.root);
  const texts = types.useSelector((state) => state.swapped_caches.text);
  const dispatch = types.useDispatch();
  const ids = utils.node_ids_list_of_node_ids_string(input);
  const unknown = ids.filter((id) => !Object.hasOwn(statuses ?? {}, id));
  const self = ids.includes(nodeId);
  const taskIds = ids.filter(
    (id) => id !== nodeId && Object.hasOwn(statuses ?? {}, id),
  );
  const repeated =
    input.trim() !== "" && input.trim().split(/\s+/u).length > ids.length;
  const parentIds = new Set(
    ops.keys_of(parents ?? {}).map((id) => edgeParents?.[id]),
  );
  const childIds = new Set(
    ops.keys_of(children ?? {}).map((id) => edgeChildren?.[id]),
  );
  const existingParents = taskIds.filter((id) => parentIds.has(id));
  const existingChildren = taskIds.filter((id) => childIds.has(id));
  const newParents = taskIds.filter((id) => !parentIds.has(id));
  const newChildren = taskIds.filter((id) => !childIds.has(id));
  const commonError = unknown.length > 0 || self;
  const blocked = commonError || taskIds.length === 0;
  const parentBlocked = blocked || nodeId === root || newParents.length === 0;
  const childBlocked =
    blocked || taskIds.includes(root) || newChildren.length === 0;

  return (
    <div className="grid gap-2">
      <label className="grid gap-1">
        Task IDs
        <textarea
          rows={2}
          className="min-w-0 w-full box-border"
          value={input}
          onChange={(event) => setInput(event.currentTarget.value)}
          aria-invalid={commonError}
        />
      </label>
      {taskIds.length > 0 && (
        <ul
          aria-label="Dependency candidates"
          className="m-0 max-h-32 overflow-auto pl-5"
        >
          {taskIds.map((id) => (
            <li key={id} className="[overflow-wrap:anywhere]">
              {texts?.[id]?.trim() || "Untitled task"}{" "}
              <code className="text-xs">({id})</code>
            </li>
          ))}
        </ul>
      )}
      <div role="status" className="text-sm">
        {unknown.length > 0 && (
          <p className="m-0">Unknown task IDs {unknown.join(", ")}.</p>
        )}
        {self && <p className="m-0">A task cannot depend on itself.</p>}
        {repeated && <p className="m-0">Repeated IDs are listed once.</p>}
        {existingParents.length > 0 && (
          <p className="m-0">
            Already parents {existingParents.join(", ")}; skipped when adding
            parents.
          </p>
        )}
        {existingChildren.length > 0 && (
          <p className="m-0">
            Already children {existingChildren.join(", ")}; skipped when adding
            children.
          </p>
        )}
        {(nodeId === root || taskIds.includes(root)) && (
          <p className="m-0">The root task cannot be a child.</p>
        )}
      </div>
      <div className="flex flex-wrap items-baseline gap-2">
        <label className="flex items-baseline gap-2">
          Dependency type
          <select
            value={edgeType}
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (types.is_TEdgeType(value)) setEdgeType(value);
            }}
          >
            {types.edgeTypeValues.map((type) => (
              <option value={type} key={type}>
                {type}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="btn-icon"
          disabled={parentBlocked}
          onClick={() =>
            dispatch(
              actions.add_edges_action(
                newParents.map((p) => ({ p, c: nodeId, t: edgeType })),
              ),
            )
          }
          onDoubleClick={utils.prevent_propagation}
        >
          Add parents
        </button>
        <button
          type="button"
          className="btn-icon"
          disabled={childBlocked}
          onClick={() =>
            dispatch(
              actions.add_edges_action(
                newChildren.map((c) => ({ p: nodeId, c, t: edgeType })),
              ),
            )
          }
          onDoubleClick={utils.prevent_propagation}
        >
          Add children
        </button>
      </div>
    </div>
  );
};
