import type { StyleProp, TextStyle, ViewStyle } from 'react-native';

export type TextFormField = {
  id: string;
  type: 'text';
  label: string;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
};

export type DynamicFormField = TextFormField;

export type DynamicFormTrackingMetadata = {
  eventType: string;
  campaignId?: string;
  variantId?: string;
  source?: string;
};

export type DynamicFormConfig = {
  schemaVersion?: number;
  id: string;
  version: number;
  title?: string;
  submitButtonText: string;
  fields: DynamicFormField[];
  tracking: DynamicFormTrackingMetadata;
};

export type DynamicFormValues = Record<string, string>;

export type DynamicFormSubmitPayload = {
  payloadVersion: number;
  formId: string;
  formVersion: number;
  submittedAt: string;
  values: DynamicFormValues;
  tracking: DynamicFormTrackingMetadata;
};

export type DynamicFormSubmissionResult = {
  ok: true;
  payload: DynamicFormSubmitPayload;
};

export type DynamicFormErrorCode =
  | 'config_error'
  | 'validation_error'
  | 'submission_error'
  | 'network_error'
  | 'unsupported_field_type';

export type DynamicFormError = {
  code: DynamicFormErrorCode;
  message: string;
  fieldId?: string;
  cause?: unknown;
};

export type DynamicFormClientOptions = {
  fetchFormConfig: (formId: string) => Promise<DynamicFormConfig>;
  submitForm?: (payload: DynamicFormSubmitPayload) => Promise<void>;
  trackEvent?: (
    eventType: string,
    properties: Record<string, unknown>,
  ) => Promise<void>;
  now?: () => Date;
};

export type DynamicFormClientLike = {
  fetchFormConfig: (formId: string) => Promise<DynamicFormConfig>;
  submitValues: (
    config: DynamicFormConfig,
    values: DynamicFormValues,
  ) => Promise<DynamicFormSubmissionResult>;
};

export type DynamicFormProps = {
  formId: string;
  client: DynamicFormClientLike;
  onSuccess?: (result: DynamicFormSubmissionResult) => void;
  onError?: (error: DynamicFormError) => void;
  loadingLabel?: string;
  style?: StyleProp<ViewStyle>;
  titleStyle?: StyleProp<TextStyle>;
  labelStyle?: StyleProp<TextStyle>;
  inputStyle?: StyleProp<TextStyle>;
  buttonStyle?: StyleProp<ViewStyle>;
  buttonTextStyle?: StyleProp<TextStyle>;
  errorTextStyle?: StyleProp<TextStyle>;
};
