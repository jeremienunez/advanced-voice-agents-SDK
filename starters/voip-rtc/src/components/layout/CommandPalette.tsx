import { useEffect, useMemo, useRef, useState } from "react";
import {
  searchCommands,
  type StudioCommand,
} from "../../domain/app/commands.js";
import { Icon, type IconName } from "../ui/Icon.js";

const KIND_ICONS: Record<StudioCommand["kind"], IconName> = {
  call: "call",
  create: "plus",
  open: "chevron",
  resume: "build",
  theme: "sun",
};

export function CommandPalette({
  commands,
  onClose,
  onRun,
}: {
  commands: StudioCommand[];
  onClose: () => void;
  onRun: (command: StudioCommand) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const matches = useMemo(
    () => searchCommands(commands, query),
    [commands, query],
  );
  const selected = matches[Math.min(cursor, matches.length - 1)];

  /* showModal gives the focus trap, Escape and focus return for free */
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  useEffect(() => {
    if (!selected) return;
    document
      .getElementById(`command-${selected.id}`)
      ?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  const run = (command: StudioCommand) => {
    onClose();
    onRun(command);
  };

  return (
    <dialog
      aria-label="Search the studio"
      className="palette"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      ref={dialogRef}
    >
      <div className="paletteField">
        <Icon name="search" />
        <input
          aria-activedescendant={selected ? `command-${selected.id}` : undefined}
          aria-controls="palette-results"
          aria-expanded="true"
          aria-label="Search agents and screens"
          autoFocus
          onChange={(event) => {
            setQuery(event.target.value);
            setCursor(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              const step = event.key === "ArrowDown" ? 1 : -1;
              const size = Math.max(matches.length, 1);
              setCursor((current) => (current + step + size) % size);
            }
            if (event.key === "Enter" && selected) {
              event.preventDefault();
              run(selected);
            }
          }}
          placeholder="Call an agent, open a screen"
          role="combobox"
          value={query}
        />
      </div>
      <ul className="paletteResults" id="palette-results" role="listbox">
        {matches.map((command) => (
          <li
            aria-selected={command === selected}
            id={`command-${command.id}`}
            key={command.id}
            onClick={() => run(command)}
            onPointerMove={() => setCursor(matches.indexOf(command))}
            role="option"
          >
            <Icon name={KIND_ICONS[command.kind]} />
            <span>{command.label}</span>
            <small>{command.hint}</small>
          </li>
        ))}
      </ul>
      {matches.length === 0 ? (
        <p className="paletteEmpty">Nothing matches “{query}”.</p>
      ) : null}
    </dialog>
  );
}
