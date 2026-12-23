import React from 'react';

export interface FormFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export const FormField = React.forwardRef<HTMLInputElement, FormFieldProps>(
  ({ label, error, id, ...inputProps }, ref) => {
    const fieldId = id ?? inputProps.name;
    const errId = error && fieldId ? `${fieldId}-err` : undefined;

    return (
      <div className="dg-field">
        <label htmlFor={fieldId}>
          {label}
          <input
            ref={ref}
            id={fieldId}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={errId}
            {...inputProps}
          />
        </label>
        {error && (
          <span id={errId} className="field-err" role="alert">
            {error}
          </span>
        )}
      </div>
    );
  }
);

FormField.displayName = 'FormField';
