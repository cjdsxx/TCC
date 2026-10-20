interface TileProps {
  readonly label: string;
  readonly value: string;
  readonly note: string;
}

export function Tile({ label, value, note }: TileProps) {
  return (
    <dl className="tile">
      <dt className="tile-label">{label}</dt>
      <dd className="tile-value">{value}</dd>
      <dd className="tile-note">{note}</dd>
    </dl>
  );
}
