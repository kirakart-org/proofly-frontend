import { Link, type LinkProps } from "react-router-dom";
import { useStudioSession } from "./use-studio";

/** Leaves the Studio, asking first when there is unsaved or in-progress work. */
export function StudioLink({ onClick, ...props }: LinkProps) {
  const { dirty, generation } = useStudioSession();
  return (
    <Link
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        const warning = generation?.progress
          ? "Your website is still being generated. Leave the Studio anyway?"
          : dirty
            ? "You have unsaved changes. Leave the Studio without saving?"
            : null;
        if (warning && !window.confirm(warning)) event.preventDefault();
      }}
    />
  );
}
