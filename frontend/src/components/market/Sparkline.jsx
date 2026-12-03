export function Sparkline({ history = [], changePct = null }) {
  const width = 180;
  const height = 44;
  const padY = 5;

  let stroke = 'var(--text-muted)';
  if (Number.isFinite(changePct)) {
    if (changePct > 0) stroke = 'var(--green)';
    else if (changePct < 0) stroke = 'var(--red)';
  }

  if (history.length < 2) {
    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        style={{ width: '100%', height: '100%', display: 'block' }}
        aria-hidden="true"
      >
        <line
          x1="0"
          y1={height / 2}
          x2={width}
          y2={height / 2}
          stroke="var(--border-color)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
      </svg>
    );
  }

  const min = Math.min(...history);
  const max = Math.max(...history);
  const span = max - min;

  const pts = history.map((val, idx) => {
    const x = (idx / (history.length - 1)) * width;
    const y =
      span === 0
        ? height / 2
        : height - padY - ((val - min) / span) * (height - padY * 2);
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });

  const polyline = pts.join(' ');
  const area = `0,${height} ${polyline} ${width},${height}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      style={{ width: '100%', height: '100%', display: 'block' }}
      aria-hidden="true"
    >
      <polygon points={area} fill={stroke} fillOpacity="0.12" />
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={polyline}
      />
    </svg>
  );
}
