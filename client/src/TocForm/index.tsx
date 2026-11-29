import * as React from "react";

import * as actions from "src/actions";
import { parseToc } from "src/ops";
import * as types from "src/types";
import Component from "./Component";

const TocForm = (props: { nodeId: types.TNodeId }) => {
  const [selected, setSelected] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const dispatch = types.useDispatch();
  const ref = React.useRef<HTMLTextAreaElement>(null);
  const onClick = React.useCallback(() => {
    const input = ref.current;
    if (!input) return;
    const parsed = parseToc(input.value);
    setError(parsed.ok ? null : parsed.message);
    if (!parsed.ok) {
      input.focus();
      return;
    }
    dispatch(
      actions.parseTocAction({ nodeId: props.nodeId, text: input.value }),
    );
  }, [props.nodeId, dispatch]);
  const toggleSelected = React.useCallback(() => {
    setSelected((prev) => !prev);
  }, [setSelected]);

  React.useEffect(() => {
    if (selected) {
      ref.current?.focus();
    }
  }, [selected, ref]);

  return (
    <Component
      onClick={onClick}
      error={error}
      clearError={() => setError(null)}
      ref={ref}
      selected={selected}
      toggleSelected={toggleSelected}
    />
  );
};

export default TocForm;
