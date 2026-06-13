import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import type {
  DynamicFormConfig,
  DynamicFormError,
  DynamicFormErrorCode,
  DynamicFormProps,
  DynamicFormValues,
} from './types';
import {
  buildDynamicFormError,
  validateDynamicFormValues,
} from './validation';

export function DynamicForm({
  formId,
  client,
  onSuccess,
  onError,
  loadingLabel = 'Loading form',
  style,
  titleStyle,
  labelStyle,
  inputStyle,
  buttonStyle,
  buttonTextStyle,
  errorTextStyle,
}: DynamicFormProps) {
  const [config, setConfig] = useState<DynamicFormConfig | null>(null);
  const [values, setValues] = useState<DynamicFormValues>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    let isMounted = true;

    setIsLoading(true);
    setFormError(null);

    client
      .fetchFormConfig(formId)
      .then((nextConfig) => {
        if (!isMounted) {
          return;
        }
        setConfig(nextConfig);
        setValues(createInitialValues(nextConfig));
      })
      .catch((error: DynamicFormError) => {
        if (!isMounted) {
          return;
        }
        const formLoadError = normalizeError(
          error,
          'Failed to load dynamic form.',
          'network_error',
        );
        setFormError(formLoadError.message);
        onErrorRef.current?.(formLoadError);
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [client, formId]);

  const isSubmitDisabled = useMemo(
    () => isLoading || isSubmitting || config === null,
    [config, isLoading, isSubmitting],
  );

  async function handleSubmit() {
    if (!config) {
      return;
    }

    const validationErrors = validateDynamicFormValues(config, values);
    if (validationErrors.length > 0) {
      const nextErrors = toFieldErrorMap(validationErrors);
      setErrors(nextErrors);
      onError?.(validationErrors[0]);
      return;
    }

    setErrors({});
    setFormError(null);
    setIsSubmitting(true);

    try {
      const result = await client.submitValues(config, values);
      onSuccess?.(result);
    } catch (error) {
      const submitError = normalizeError(
        error,
        'Failed to submit dynamic form.',
        'submission_error',
      );
      setFormError(submitError.message);
      onError?.(submitError);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <View style={style}>
        <ActivityIndicator accessibilityLabel={loadingLabel} />
      </View>
    );
  }

  if (!config) {
    return (
      <View style={style}>
        {formError ? <Text style={errorTextStyle}>{formError}</Text> : null}
      </View>
    );
  }

  return (
    <View style={style}>
      {config.title ? <Text style={titleStyle}>{config.title}</Text> : null}

      {config.fields.map((field) => (
        <View key={field.id}>
          <Text style={labelStyle}>{field.label}</Text>
          <TextInput
            accessibilityLabel={field.label}
            maxLength={field.maxLength}
            multiline={false}
            onChangeText={(value) => {
              setValues((currentValues) => ({
                ...currentValues,
                [field.id]: value,
              }));
              setErrors((currentErrors) => ({
                ...currentErrors,
                [field.id]: '',
              }));
            }}
            placeholder={field.placeholder}
            style={inputStyle}
            value={values[field.id] ?? ''}
          />
          {errors[field.id] ? (
            <Text style={errorTextStyle}>{errors[field.id]}</Text>
          ) : null}
        </View>
      ))}

      {formError ? <Text style={errorTextStyle}>{formError}</Text> : null}

      <Pressable
        accessibilityRole="button"
        disabled={isSubmitDisabled}
        onPress={handleSubmit}
        style={buttonStyle}
      >
        <Text style={buttonTextStyle}>
          {isSubmitting ? 'Submitting...' : config.submitButtonText}
        </Text>
      </Pressable>
    </View>
  );
}

function createInitialValues(config: DynamicFormConfig): DynamicFormValues {
  return config.fields.reduce<DynamicFormValues>((values, field) => {
    values[field.id] = '';
    return values;
  }, {});
}

function toFieldErrorMap(errors: DynamicFormError[]): Record<string, string> {
  return errors.reduce<Record<string, string>>((fieldErrors, error) => {
    if (error.fieldId) {
      fieldErrors[error.fieldId] = error.message;
    }
    return fieldErrors;
  }, {});
}

function normalizeError(
  error: unknown,
  fallbackMessage: string,
  fallbackCode: DynamicFormErrorCode,
): DynamicFormError {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    'message' in error
  ) {
    return error as DynamicFormError;
  }

  return buildDynamicFormError(
    fallbackCode,
    fallbackMessage,
    undefined,
    error,
  );
}
