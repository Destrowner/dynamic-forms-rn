import { DynamicFormClient, toTrackingProperties } from '../DynamicFormClient';
import type { DynamicFormConfig } from '../types';

const config: DynamicFormConfig = {
  schemaVersion: 1,
  id: 'profile_preferences',
  version: 2,
  submitButtonText: 'Send',
  fields: [
    {
      id: 'favorite_category',
      type: 'text',
      label: 'Favorite category',
      required: true,
    },
  ],
  tracking: {
    eventType: 'dynamic_form_submit',
    campaignId: 'cmp_123',
    variantId: 'variant_a',
    source: 'react_native_sdk',
  },
};

describe('DynamicFormClient', () => {
  it('builds and submits a stable payload', async () => {
    const submitForm = jest.fn().mockResolvedValue(undefined);
    const client = new DynamicFormClient({
      fetchFormConfig: async () => config,
      submitForm,
      now: () => new Date('2026-01-01T12:00:00.000Z'),
    });

    const result = await client.submitValues(config, {
      favorite_category: 'sneakers',
    });

    expect(result.payload).toEqual({
      payloadVersion: 1,
      formId: 'profile_preferences',
      formVersion: 2,
      submittedAt: '2026-01-01T12:00:00.000Z',
      values: {
        favorite_category: 'sneakers',
      },
      tracking: config.tracking,
    });
    expect(submitForm).toHaveBeenCalledWith(result.payload);
  });

  it('falls back to trackEvent when submitForm is not provided', async () => {
    const trackEvent = jest.fn().mockResolvedValue(undefined);
    const client = new DynamicFormClient({
      fetchFormConfig: async () => config,
      trackEvent,
      now: () => new Date('2026-01-01T12:00:00.000Z'),
    });

    await client.submitValues(config, {
      favorite_category: 'sneakers',
    });

    expect(trackEvent).toHaveBeenCalledWith(
      'dynamic_form_submit',
      expect.objectContaining({
        form_id: 'profile_preferences',
        form_version: 2,
      }),
    );
  });

  it('throws a typed error on failed submission', async () => {
    const client = new DynamicFormClient({
      fetchFormConfig: async () => config,
      submitForm: async () => {
        throw new Error('Network failed');
      },
    });

    await expect(
      client.submitValues(config, { favorite_category: 'sneakers' }),
    ).rejects.toMatchObject({
      code: 'submission_error',
    });
  });
});

describe('toTrackingProperties', () => {
  it('uses documented tracking property names', () => {
    const client = new DynamicFormClient({
      fetchFormConfig: async () => config,
      submitForm: async () => undefined,
      now: () => new Date('2026-01-01T12:00:00.000Z'),
    });
    const payload = client.buildSubmitPayload(config, {
      favorite_category: 'sneakers',
    });

    expect(toTrackingProperties(payload)).toEqual({
      form_id: 'profile_preferences',
      form_version: 2,
      submitted_at: '2026-01-01T12:00:00.000Z',
      campaign_id: 'cmp_123',
      variant_id: 'variant_a',
      source: 'react_native_sdk',
      values: {
        favorite_category: 'sneakers',
      },
    });
  });
});
