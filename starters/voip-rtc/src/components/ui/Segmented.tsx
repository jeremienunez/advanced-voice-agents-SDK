import { useLayoutEffect, useRef } from "react";

export interface SegmentedOption<T extends string> {
  count?: number;
  label: string;
  value: T;
}

export function Segmented<T extends string>({
  label,
  onValueChange,
  options,
  value,
}: {
  label: string;
  onValueChange: (value: T) => void;
  options: Array<SegmentedOption<T>>;
  value: T;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const chosen = options.findIndex((option) => option.value === value);
  const previous = useRef(chosen);

  /* the inverted layer is cut to the size of the choice */
  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const cut = () => {
      const button = host.querySelectorAll("button")[chosen];
      if (!button) return;
      host.style.setProperty("--cut-left", `${button.offsetLeft}px`);
      host.style.setProperty("--cut-right", `${host.clientWidth - button.offsetLeft - button.offsetWidth}px`);
    };
    host.dataset.move = chosen === previous.current ? "" : chosen > previous.current ? "right" : "left";
    previous.current = chosen;
    cut();
    const observer = new ResizeObserver(cut);
    observer.observe(host);
    return () => observer.disconnect();
  }, [chosen, options.length]);

  return (
    <div aria-label={label} className="segmented" ref={hostRef} role="group">
      {options.map((option) => (
        <button
          aria-pressed={option.value === value}
          key={option.value}
          onClick={() => onValueChange(option.value)}
          type="button"
        >
          <OptionText {...option} />
        </button>
      ))}
      <div aria-hidden="true" className="segmentedCut">
        {options.map((option) => (
          <span key={option.value}><OptionText {...option} /></span>
        ))}
      </div>
    </div>
  );
}

function OptionText({ count, label }: { count?: number; label: string }) {
  return <>{label}{count === undefined ? null : <small>{count}</small>}</>;
}
