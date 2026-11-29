import * as React from "react";

import AutoHeightTextArea from "src/AutoHeightTextArea";
import * as consts from "src/consts";

const TocForm = ({
  ref,
  ...props
}: {
  onClick: () => void;
  selected: boolean;
  toggleSelected: () => void;
  error: string | null;
  clearError: () => void;
} & {
  ref: React.RefObject<null | HTMLTextAreaElement>;
}) => {
  const id = React.useId();
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  return (
    <div className="max-w-full min-w-0">
      <button
        type="button"
        className="btn-icon"
        onClick={props.toggleSelected}
        aria-label="Import task outline"
        aria-expanded={props.selected}
      >
        {consts.TOC_MARK}
      </button>
      <div hidden={!props.selected} className="mt-2 space-y-2">
        <label htmlFor={id}>Task outline</label>
        <div id={helpId} className="text-sm">
          Start each line with the estimate in hours, then the task name. Use
          one space for each nesting level.
          <pre className="my-1 whitespace-pre-wrap">
            {"1 Write outline\n 0.5 Check references"}
          </pre>
        </div>
        <AutoHeightTextArea
          id={id}
          className="min-w-0 w-full box-border px-2 py-1"
          aria-invalid={props.error !== null}
          aria-describedby={props.error ? `${helpId} ${errorId}` : helpId}
          ref={ref}
          text=""
          onChange={props.clearError}
        />
        {props.error && (
          <p id={errorId} role="alert" className="my-1 text-sm">
            {props.error}
          </p>
        )}
        <button type="button" onClick={props.onClick} className="btn-icon">
          Create tasks
        </button>
      </div>
    </div>
  );
};

export default TocForm;
