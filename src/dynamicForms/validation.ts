import type {
  DynamicFormConfig,
  DynamicFormError,
  DynamicFormErrorCode,
  DynamicFormValues,
} from './types';

export function buildDynamicFormError(
  code: DynamicFormErrorCode,
  message: string,
  fieldId?: string,
  cause?: unknown,
): DynamicFormError {
  return { code, message, fieldId, cause };
}

export function validateDynamicFormConfig(
  config: DynamicFormConfig,
): DynamicFormError[] {
  const errors: DynamicFormError[] = [];

  if (!config.id) {
    errors.push(buildDynamicFormError('config_error', 'Form id is required.'));
  }

  if (!Number.isInteger(config.version) || config.version < 1) {
    errors.push(
      buildDynamicFormError(
        'config_error',
        'Form version must be a positive integer.',
      ),
    );
  }

  if (!config.submitButtonText) {
    errors.push(
      buildDynamicFormError('config_error', 'Submit button text is required.'),
    );
  }

  if (!config.tracking?.eventType) {
    errors.push(
      buildDynamicFormError('config_error', 'Tracking event type is required.'),
    );
  }

  if (config.fields.length < 1 || config.fields.length > 5) {
    errors.push(
      buildDynamicFormError('config_error', 'Form must contain 1 to 5 fields.'),
    );
  }

  const seenFieldIds = new Set<string>();
  for (const field of config.fields) {
    if (!field.id) {
      errors.push(buildDynamicFormError('config_error', 'Field id is required.'));
      continue;
    }

    if (seenFieldIds.has(field.id)) {
      errors.push(
        buildDynamicFormError(
          'config_error',
          `Duplicate field id "${field.id}".`,
          field.id,
        ),
      );
    }
    seenFieldIds.add(field.id);

    if (field.type !== 'text') {
      errors.push(
        buildDynamicFormError(
          'unsupported_field_type',
          `Unsupported field type "${String(field.type)}".`,
          field.id,
        ),
      );
    }

    if (!field.label) {
      errors.push(
        buildDynamicFormError('config_error', 'Field label is required.', field.id),
      );
    }

    if (
      field.maxLength !== undefined &&
      (!Number.isInteger(field.maxLength) || field.maxLength < 1)
    ) {
      errors.push(
        buildDynamicFormError(
          'config_error',
          'Field maxLength must be a positive integer.',
          field.id,
        ),
      );
    }
  }

  return errors;
}

export function validateDynamicFormValues(
  config: DynamicFormConfig,
  values: DynamicFormValues,
): DynamicFormError[] {
  const errors: DynamicFormError[] = [];

  for (const field of config.fields) {
    const value = values[field.id] ?? '';
    const trimmedValue = value.trim();

    if (field.required && trimmedValue.length === 0) {
      errors.push(
        buildDynamicFormError(
          'validation_error',
          `${field.label} is required.`,
          field.id,
        ),
      );
    }

    if (field.maxLength !== undefined && value.length > field.maxLength) {
      errors.push(
        buildDynamicFormError(
          'validation_error',
          `${field.label} must be ${field.maxLength} characters or less.`,
          field.id,
        ),
      );
    }
  }

  return errors;
}
