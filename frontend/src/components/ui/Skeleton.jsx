export function Skeleton({ width = '100%', height = 16, style = {} }) {
  return (
    <div
      className="ui-skeleton"
      style={{ width, height, ...style }}
      aria-hidden="true"
    />
  );
}
