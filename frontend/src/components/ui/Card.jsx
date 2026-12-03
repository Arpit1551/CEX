export function Card({
  children,
  raised = false,
  compact = false,
  className = '',
  ...props
}) {
  const classes = [
    'ui-card',
    raised ? 'ui-card--raised' : '',
    compact ? 'ui-card--compact' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} {...props}>
      {children}
    </div>
  );
}
