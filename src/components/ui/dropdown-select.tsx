import { Check, ChevronDown } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

export type DropdownSelectOption<Value extends string> = {
  value: Value;
  label: string;
};

export function DropdownSelect<Value extends string>({
  value,
  options,
  onValueChange,
  ariaLabel,
  disabled = false,
}: {
  value: Value;
  options: DropdownSelectOption<Value>[];
  onValueChange: (value: Value) => void;
  ariaLabel: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selectedIndex = options.findIndex((option) => option.value === value);
  const selectedOption = options[selectedIndex];

  useEffect(() => {
    if (!open) return;

    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    const frame = requestAnimationFrame(() => {
      const index = selectedIndex >= 0 ? selectedIndex : 0;
      listRef.current
        ?.querySelectorAll<HTMLButtonElement>('[role="option"]')
        [index]?.focus();
    });

    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      cancelAnimationFrame(frame);
    };
  }, [open, selectedIndex]);

  function focusOption(index: number) {
    if (options.length === 0) return;
    const nextIndex = (index + options.length) % options.length;
    setActiveIndex(nextIndex);
    listRef.current
      ?.querySelectorAll<HTMLButtonElement>('[role="option"]')
      [nextIndex]?.focus();
  }

  function openAt(index: number) {
    setActiveIndex(index >= 0 ? index : 0);
    setOpen(true);
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (
      event.key === "ArrowDown" ||
      event.key === "ArrowUp" ||
      event.key === "Enter" ||
      event.key === " "
    ) {
      event.preventDefault();
      openAt(selectedIndex);
    }
  }

  function handleListKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const focusedIndex = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('[role="option"]'),
    ).indexOf(document.activeElement as HTMLElement);

    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusOption(focusedIndex + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      focusOption(focusedIndex - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusOption(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusOption(options.length - 1);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  }

  function chooseOption(option: DropdownSelectOption<Value>) {
    onValueChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div className="dropdown-select" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="dropdown-select-trigger"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        disabled={disabled}
        onClick={() => {
          if (open) {
            setOpen(false);
          } else {
            openAt(selectedIndex);
          }
        }}
        onKeyDown={handleTriggerKeyDown}
      >
        <span>{selectedOption?.label ?? value}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div
          ref={listRef}
          id={listId}
          className="dropdown-select-menu"
          role="listbox"
          aria-label={ariaLabel}
          onKeyDown={handleListKeyDown}
        >
          {options.map((option, index) => {
            const selected = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={selected}
                tabIndex={activeIndex === index ? 0 : -1}
                className="dropdown-select-option"
                onFocus={() => setActiveIndex(index)}
                onClick={() => chooseOption(option)}
              >
                <span>{option.label}</span>
                {selected && <Check size={16} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
