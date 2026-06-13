import type { DynamicFormConfig } from '../types';
import {
  validateDynamicFormConfig,
  validateDynamicFormValues,
} from '../validation';

function createConfig(fields: DynamicFormConfig['fields']): DynamicFormConfig {
  return {
    schemaVersion: 1,
    id: 'profile_preferences',
    version: 1,
    submitButtonText: 'Submit',
    fields,
    tracking: {
      eventType: 'dynamic_form_submit',
      source: 'react_native_sdk',
    },
  };
}

describe('validateDynamicFormConfig', () => {
  it('accepts a valid config with one text field', () => {
    const errors = validateDynamicFormConfig(
      createConfig([
        {
          id: 'favorite_category',
          type: 'text',
          label: 'Favorite category',
        },
      ]),
    );

    expect(errors).toEqual([]);
  });

  it('rejects a config with no fields', () => {
    const errors = validateDynamicFormConfig(createConfig([]));

    expect(errors[0]).toMatchObject({
      code: 'config_error',
      message: 'Form must contain 1 to 5 fields.',
    });
  });

  it('rejects a config with more than five fields', () => {
    const errors = validateDynamicFormConfig(
      createConfig(
        Array.from({ length: 6 }, (_, index) => ({
          id: `field_${index}`,
          type: 'text',
          label: `Field ${index}`,
        })),
      ),
    );

    expect(errors[0].message).toBe('Form must contain 1 to 5 fields.');
  });

  it('rejects duplicate field ids', () => {
    const errors = validateDynamicFormConfig(
      createConfig([
        { id: 'name', type: 'text', label: 'Name' },
        { id: 'name', type: 'text', label: 'Name again' },
      ]),
    );

    expect(errors).toContainEqual(
      expect.objectContaining({
        code: 'config_error',
        fieldId: 'name',
      }),
    );
  });

  it('rejects unsupported field types from server config', () => {
    const errors = validateDynamicFormConfig(
      createConfig([
        {
          id: 'birth_date',
          type: 'date',
          label: 'Birth date',
        } as unknown as DynamicFormConfig['fields'][number],
      ]),
    );

    expect(errors).toContainEqual(
      expect.objectContaining({
        code: 'unsupported_field_type',
        fieldId: 'birth_date',
      }),
    );
  });
});

describe('validateDynamicFormValues', () => {
  it('rejects an empty required text input', () => {
    const config = createConfig([
      { id: 'name', type: 'text', label: 'Name', required: true },
    ]);

    const errors = validateDynamicFormValues(config, { name: '   ' });

    expect(errors[0]).toMatchObject({
      code: 'validation_error',
      fieldId: 'name',
    });
  });

  it('rejects a value longer than maxLength', () => {
    const config = createConfig([
      { id: 'nickname', type: 'text', label: 'Nickname', maxLength: 3 },
    ]);

    const errors = validateDynamicFormValues(config, { nickname: 'alex' });

    expect(errors[0]).toMatchObject({
      code: 'validation_error',
      fieldId: 'nickname',
    });
  });
});
