export function EmptyState({ title, description, action = null }) {
  return (
    <div className="ui-empty">
      <h3 className="ui-empty-title">{title}</h3>
      {description && <p className="ui-empty-desc">{description}</p>}
      {action}
    </div>
  );
}
