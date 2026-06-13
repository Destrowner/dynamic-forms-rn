# Bloomreach Dynamic Forms RN Draft

Small TypeScript/React Native assignment project for a Dynamic Forms SDK feature.

The implementation is intentionally light: it focuses on public API shape, payload contracts,
validation, and a simple native React Native component.

## What's included

- `docs/dynamic-forms-design.md`: concise design, payload specs, API example, and QA strategy.
- `src/dynamicForms/DynamicForm.tsx`: React Native form component.
- `src/dynamicForms/DynamicFormClient.ts`: injectable fetch/submit/tracking client.
- `src/dynamicForms/types.ts`: public TypeScript contracts.
- `src/dynamicForms/validation.ts`: internal validation helpers.
- `src/dynamicForms/__tests__`: focused unit tests.

## Public API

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
  onSuccess={(result) => console.log(result.payload.formId)}
  onError={(error) => console.error(error.code)}
/>
```

See `docs/dynamic-forms-design.md` for the design notes and payload examples.

## Scripts

```sh
npm install
npm run typecheck
npm test
```
