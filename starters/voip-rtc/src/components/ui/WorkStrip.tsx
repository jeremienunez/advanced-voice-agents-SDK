/** Says what is running, without pretending to know how far along it is. */
export function WorkStrip({ detail, title }: { detail: string; title: string }) {
  return (
    <div className="workStrip" role="status">
      <strong>{title}</strong>
      <p>{detail}</p>
      <div className="workStripBar" aria-hidden="true" />
    </div>
  );
}
