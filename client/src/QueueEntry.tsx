import * as React from "react";
import { TaskPrediction } from "./TaskPrediction";

import CopyNodeIdButton from "./CopyNodeIdButton";
import { EntryButtons } from "./EntryButtons";
import { EntryInfos } from "./EntryInfos";
import { EntryWrapper } from "./EntryWrapper";
import { ShowDetailsButton } from "./ShowDetailsButton";
import { StartOrStopButtons } from "./StartOrStopButtons";
import { TextArea } from "./TextArea";
import { TodoToDoneButton } from "./TodoToDoneButton";
import { TodoToDontButton } from "./TodoToDontButton";

import * as consts from "./consts";
import * as hooks from "./hooks";
import { useSelector, useRawSelector } from "./types";
import * as types from "./types";
import * as utils from "./utils";
import TopButton from "./TopButton";

export const QueueEntry = (props: {
  node_id: types.TNodeId;
  index: number;
}) => {
  const isRoot = useRawSelector((state) =>
    Object.hasOwn(state.data.nodes, props.node_id)
      ? props.node_id === state.data.root
      : null,
  );
  return isRoot !== null ? (
    <QueueEntryByStatus
      node_id={props.node_id}
      index={props.index}
      isRoot={isRoot}
    />
  ) : (
    <div className="w-[1px] h-[1px]" /> // `null` is not allowed as Virtuoso does not allow 0-height elements.
  );
};

const QueueEntryByStatus = (props: {
  node_id: types.TNodeId;
  index: number;
  isRoot: boolean;
}) => {
  const status = utils.assertV(
    useSelector((state) => state.swapped_nodes.status?.[props.node_id]),
  );
  return status === "todo" ? (
    <TodoQueueEntry
      node_id={props.node_id}
      index={props.index}
      isRoot={props.isRoot}
    />
  ) : (
    <NonTodoQueueEntry
      node_id={props.node_id}
      status={status}
      isRoot={props.isRoot}
    />
  );
};

const NonTodoQueueEntry = (props: {
  node_id: types.TNodeId;
  status: types.TStatus;
  isRoot: boolean;
}) => {
  const status = props.status;
  const to_tree = utils.useToTree(props.node_id);
  const handleKeyDown = hooks.useTaskShortcutKeys(
    props.node_id,
    consts.TREE_PREFIX,
  );
  const id = utils.queue_textarea_id_of(props.node_id);

  return (
    <EntryWrapper node_id={props.node_id} component="div">
      <div className="flex items-end w-fit">
        <TextArea
          node_id={props.node_id}
          id={id}
          className={utils.join(
            "w-[29em] px-[0.75em] py-[0.5em]",
            status === "done"
              ? "text-red-600 dark:text-red-400"
              : status === "dont"
                ? "text-neutral-500"
                : null,
          )}
          onKeyDown={handleKeyDown}
        />
        <EntryInfos node_id={props.node_id} isRoot={props.isRoot} />
      </div>
      <EntryButtons
        node_id={props.node_id}
        isRoot={props.isRoot}
        status={status}
        jumpButton={<button onClick={to_tree}>←</button>}
      />
    </EntryWrapper>
  );
};

const TodoQueueEntry = (props: {
  node_id: types.TNodeId;
  index: number;
  isRoot: boolean;
}) => {
  const leaf_estimates_sum = utils.assertV(
    useSelector(
      (state) => state.swapped_caches.leaf_estimates_sum?.[props.node_id],
    ),
  );
  const percentiles = utils.assertV(
    useSelector((state) => state.swapped_caches.percentiles?.[props.node_id]),
  );
  const text = utils.assertV(
    useSelector((state) => state.swapped_caches.text?.[props.node_id]),
  );
  const toTree = utils.useToTree(props.node_id);
  const isRunning = utils.useIsRunning(props.node_id);

  return (
    <>
      <div
        className={utils.join(
          "flex items-baseline gap-x-[0.25em] pb-[0.125em] w-[51em]",
          isRunning && "running",
        )}
      >
        <div className="flex items-baseline gap-x-[0.25em] w-[22em]">
          <span className="w-[5em] text-right">{props.index}</span>
          <TopButton node_id={props.node_id} />
          <TodoToDoneButton node_id={props.node_id} />
          <TodoToDontButton node_id={props.node_id} />
          <ShowDetailsButton node_id={props.node_id} />
          <CopyNodeIdButton node_id={props.node_id} />
          <StartOrStopButtons node_id={props.node_id} />
        </div>
        <button
          type="button"
          className="w-[16em] inline-block whitespace-nowrap overflow-hidden text-left"
          title={text}
          onClick={toTree}
        >
          {text}
        </button>
        <EntryInfos node_id={props.node_id} isRoot={props.isRoot} />
      </div>
      <TaskPrediction
        leafEstimateSum={leaf_estimates_sum}
        percentiles={percentiles}
      />
    </>
  );
};
