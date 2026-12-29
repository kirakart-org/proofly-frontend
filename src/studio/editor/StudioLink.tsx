import { useContext } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { StudioSessionContext } from "./use-studio";

/** Leaves the Studio, asking first when there is unsaved or in-progress work. */
export function StudioLink({ onClick, ...props }: LinkProps) {
  const session = useContext(StudioSessionContext);
  return (
    <Link
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        const warning = session?.generation?.progress
          ? "Your website is still being generated. Leave the Studio anyway?"
          : session?.busy
            ? "The website is still saving or publishing. Leave the Studio anyway?"
            : session?.dirty
              ? "You have unsaved changes. Leave the Studio without saving?"
              : null;
        if (warning && !window.confirm(warning)) event.preventDefault();
      }}
    />
  );
}
