/** The agent's voice as four bars, one per band the SDK measures. */
export function VoiceMeter({
  bands,
  level,
}: {
  bands: readonly number[];
  level: number;
}) {
  return (
    <span aria-hidden="true" className="voiceMeter">
      {bands.map((band, index) => (
        <i
          key={index}
          style={{ transform: `scaleY(${Math.min(1, 0.12 + level * (0.45 + band))})` }}
        />
      ))}
    </span>
  );
}
