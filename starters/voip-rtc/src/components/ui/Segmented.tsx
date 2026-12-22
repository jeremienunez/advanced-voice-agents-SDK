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
  return (
    <div aria-label={label} className="segmented" role="group">
      {options.map((option) => (
        <button
          aria-pressed={option.value === value}
          key={option.value}
          onClick={() => onValueChange(option.value)}
          type="button"
        >
          {option.label}
          {option.count === undefined ? null : <small>{option.count}</small>}
        </button>
      ))}
    </div>
  );
}
