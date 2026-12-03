import { useId } from 'react';

export function Input({
  label,
  error,
  id,
  className = '',
  suffix = null,
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <div className={`ui-field ${className}`}>
      {label && (
        <label htmlFor={inputId} className="ui-label">
          {label}
        </label>
      )}
      <div className="ui-input-wrap">
        <input
          id={inputId}
          className={`ui-input ${error ? 'ui-input--error' : ''} ${
            suffix ? 'ui-input--has-suffix' : ''
          }`}
          aria-invalid={Boolean(error)}
          {...props}
        />
        {suffix}
      </div>
      {error && (
        <span className="ui-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
