# Dynamic Forms for React Native SDK

## Summary

This is a small React Native TypeScript SDK feature for rendering marketer-defined forms inside a host mobile app. The first version supports 1 to 5 short text inputs, then submits the collected values back to Bloomreach Engagement.

The feature is intentionally implemented in the React Native wrapper layer. That keeps the draft simple, avoids native iOS/Android changes, and lets the form inherit the host app's look and feel through normal React Native styling.

## Goals

- Render a marketer-defined form with 1 to 5 text inputs.
- Support a field label, placeholder, required flag, and optional `maxLength`.
- Support a submit button label and optional form title.
- Submit values through an injected backend or tracking adapter.
- Provide success and failure callbacks.
- Leave styling to the host app instead of shipping a fixed Bloomreach UI.

## Non-goals

- No marketer-facing form editor.
- No native iOS or Android form UI.
- No production endpoint hardcoding.
- No complex layout engine.
- No non-text fields in the first iteration.

## Architecture

The feature is split into a few small pieces:

- `DynamicForm` renders the form with React Native primitives.
- `DynamicFormClient` fetches config, validates it, builds the submit payload, and submits it.
- `validation.ts` validates server config and user-entered values.
- `types.ts` defines the public contracts.

The host app injects the integration points:

- `fetchFormConfig(formId)` for loading the server-defined form.
- `submitForm(payload)` when there is a dedicated backend endpoint.
- `trackEvent(eventType, properties)` when submission should go through the existing SDK tracking API.

If both `submitForm` and `trackEvent` exist, `submitForm` is used. That keeps the behavior explicit while still allowing a tracking-only integration.

## Data Flow

1. The host app renders `DynamicForm` with a `formId` and `DynamicFormClient`.
2. `DynamicForm` asks the client for config.
3. The client calls `fetchFormConfig(formId)` and validates the response.
4. The component renders the configured text fields.
5. The user fills the form and taps submit.
6. The component validates required and `maxLength` rules.
7. The client builds a versioned submit payload.
8. The client calls `submitForm(payload)` or `trackEvent(eventType, properties)`.
9. The component calls `onSuccess(result)` or `onError(error)`.

## Server Form Config

Example response expected from the server:

```json
{
  "schemaVersion": 1,
  "id": "profile_preferences",
  "version": 1,
  "title": "Tell us about yourself",
  "submitButtonText": "Submit",
  "fields": [
    {
      "id": "favorite_category",
      "type": "text",
      "label": "Favorite category",
      "placeholder": "e.g. sneakers",
      "required": true,
      "maxLength": 120
    }
  ],
  "tracking": {
    "eventType": "dynamic_form_submit",
    "campaignId": "cmp_123",
    "variantId": "variant_a",
    "source": "react_native_sdk"
  }
}
```

Notes:

- `schemaVersion` gives the server and SDK a path for future config changes.
- `id` and `version` identify the exact form that was submitted.
- `fields` is limited to 1 to 5 items for the first iteration.
- `type` is currently only `text`, but it is modeled as a discriminated union in TypeScript.
- `tracking.eventType` is required so the client can build a stable tracking call.

## Submit Payload

The SDK builds this payload after validation:

```json
{
  "payloadVersion": 1,
  "formId": "profile_preferences",
  "formVersion": 1,
  "submittedAt": "2026-01-01T12:00:00.000Z",
  "values": {
    "favorite_category": "sneakers"
  },
  "tracking": {
    "eventType": "dynamic_form_submit",
    "campaignId": "cmp_123",
    "variantId": "variant_a",
    "source": "react_native_sdk"
  }
}
```

When using the tracking adapter, the payload is mapped to stable event properties:

```json
{
  "form_id": "profile_preferences",
  "form_version": 1,
  "submitted_at": "2026-01-01T12:00:00.000Z",
  "campaign_id": "cmp_123",
  "variant_id": "variant_a",
  "source": "react_native_sdk",
  "values": {
    "favorite_category": "sneakers"
  }
}
```

Optional tracking properties are omitted when they are not present. The SDK should not log submitted values because they are customer-provided data.

## Public React Native API

```tsx
const dynamicFormClient = new DynamicFormClient({
  fetchFormConfig: async (formId) => {
    return api.getDynamicForm(formId);
  },
  trackEvent: async (eventType, properties) => {
    await Exponea.trackEvent(eventType, properties);
  },
});

<DynamicForm
  formId="profile_preferences"
  client={dynamicFormClient}
  style={styles.container}
  titleStyle={styles.title}
  labelStyle={styles.label}
  inputStyle={styles.input}
  buttonStyle={styles.button}
  buttonTextStyle={styles.buttonText}
  errorTextStyle={styles.error}
  onSuccess={(result) => {
    console.log(result.payload.formId);
  }}
  onError={(error) => {
    console.error(error.code);
  }}
/>;
```

The component owns local input state and loading/submitting state. The host app owns styling and integration with backend or tracking.

## Callbacks and Errors

Errors are typed with a small set of codes:

- `config_error`
- `validation_error`
- `submission_error`
- `network_error`
- `unsupported_field_type`

Callback behavior:

- Config loading failures call `onError`.
- Submit attempts with invalid values show field errors and call `onError`.
- Submit failures call `onError`.
- Successful submissions call `onSuccess` with the final payload.

The component does not call `onError` while the user is typing. It only reports validation errors when submit is attempted.

## Extensibility

The main compatibility choice is the field model:

```ts
export type DynamicFormField = TextFormField;

export type TextFormField = {
  id: string;
  type: 'text';
  label: string;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
};
```

Future field types can be added as new union members:

```ts
export type DynamicFormField =
  | TextFormField
  | SelectFormField
  | CheckboxFormField;
```

Other future-safe choices:

- `schemaVersion` and `payloadVersion` are numbers, not literal-only public types.
- New optional config fields can be added without breaking old clients.
- Styling stays in host app props.
- Submission is adapter-based, so endpoint details can change outside the component.

## Quality Strategy

For this draft, the useful coverage is small and focused:

- Unit tests for config validation: field count, duplicate ids, unsupported types.
- Unit tests for value validation: required fields and `maxLength`.
- Unit tests for submit payload construction.
- Unit tests for failed submission behavior.
- TypeScript checks for public API contracts.

Before production, I would add:

- Component tests for loading, validation messages, disabled submit state, and callbacks.
- Contract tests against sample server payloads.
- Basic accessibility checks for labels, inputs, and error text.
- Privacy review for submitted values and logging.
- Backward-compatibility tests for older `schemaVersion` values once v2 exists.

## Known Limitations

- Only text fields are implemented.
- There is no built-in config caching.
- There is no localization layer.
- There is no impression, dismiss, or partial-completion tracking yet.
- The component uses simple style props instead of custom renderers.
