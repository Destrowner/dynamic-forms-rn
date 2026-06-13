import type {
  DynamicFormClientOptions,
  DynamicFormConfig,
  DynamicFormSubmissionResult,
  DynamicFormSubmitPayload,
  DynamicFormValues,
} from './types';
import {
  buildDynamicFormError,
  validateDynamicFormConfig,
  validateDynamicFormValues,
} from './validation';

export class DynamicFormClient {
  private readonly options: DynamicFormClientOptions;

  constructor(options: DynamicFormClientOptions) {
    if (!options.submitForm && !options.trackEvent) {
      throw buildDynamicFormError(
        'config_error',
        'Either submitForm or trackEvent must be provided.',
      );
    }
    this.options = options;
  }

  async fetchFormConfig(formId: string): Promise<DynamicFormConfig> {
    try {
      const config = await this.options.fetchFormConfig(formId);
      const errors = validateDynamicFormConfig(config);

      if (errors.length > 0) {
        throw errors[0];
      }

      return config;
    } catch (error) {
      if (isDynamicFormError(error)) {
        throw error;
      }
      throw buildDynamicFormError(
        'network_error',
        'Failed to fetch dynamic form config.',
        undefined,
        error,
      );
    }
  }

  buildSubmitPayload(
    config: DynamicFormConfig,
    values: DynamicFormValues,
  ): DynamicFormSubmitPayload {
    return {
      payloadVersion: 1,
      formId: config.id,
      formVersion: config.version,
      submittedAt: (this.options.now ?? (() => new Date()))().toISOString(),
      values,
      tracking: config.tracking,
    };
  }

  async submitValues(
    config: DynamicFormConfig,
    values: DynamicFormValues,
  ): Promise<DynamicFormSubmissionResult> {
    const configErrors = validateDynamicFormConfig(config);
    if (configErrors.length > 0) {
      throw configErrors[0];
    }

    const valueErrors = validateDynamicFormValues(config, values);
    if (valueErrors.length > 0) {
      throw valueErrors[0];
    }

    const payload = this.buildSubmitPayload(config, values);

    try {
      if (this.options.submitForm) {
        await this.options.submitForm(payload);
      } else if (this.options.trackEvent) {
        await this.options.trackEvent(
          payload.tracking.eventType,
          toTrackingProperties(payload),
        );
      }
      return { ok: true, payload };
    } catch (error) {
      throw buildDynamicFormError(
        'submission_error',
        'Failed to submit dynamic form.',
        undefined,
        error,
      );
    }
  }
}

export function toTrackingProperties(
  payload: DynamicFormSubmitPayload,
): Record<string, unknown> {
  const properties = {
    form_id: payload.formId,
    form_version: payload.formVersion,
    submitted_at: payload.submittedAt,
    campaign_id: payload.tracking.campaignId,
    variant_id: payload.tracking.variantId,
    source: payload.tracking.source,
    values: payload.values,
  };

  return Object.fromEntries(
    Object.entries(properties).filter(([, value]) => value !== undefined),
  );
}

function isDynamicFormError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    'message' in error
  );
}
