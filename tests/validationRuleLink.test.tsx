import { afterEach, describe, expect, test } from 'bun:test';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { SurveyFormProvider } from '../src/context/SurveyFormContext';
import { BlockRenderer } from '../src/renderer/renderers/BlockRenderer';
import type { BlockData, ValidationRule } from '../src/types';
import { findValidationRuleLink, safeLinkUrl } from '../src/utils/validationRuleLink';

const pregnancyRule: ValidationRule = {
  operator: '==',
  value: 'Yes',
  severity: 'error',
  message: 'We cannot treat you while pregnant.',
  linkText: 'Back to our homepage',
  linkUrl: 'https://www.example.com/',
};

describe('safeLinkUrl', () => {
  test('keeps http(s) addresses and same-site paths', () => {
    expect(safeLinkUrl('https://www.example.com/')).toBe('https://www.example.com/');
    expect(safeLinkUrl(' http://example.com/shop ')).toBe('http://example.com/shop');
    expect(safeLinkUrl('/supplements')).toBe('/supplements');
  });

  test('drops script, data and protocol-relative links', () => {
    expect(safeLinkUrl('javascript:alert(1)')).toBeNull();
    expect(safeLinkUrl('data:text/html,hi')).toBeNull();
    expect(safeLinkUrl('//evil.example')).toBeNull();
    expect(safeLinkUrl('')).toBeNull();
    expect(safeLinkUrl(undefined)).toBeNull();
  });
});

describe('findValidationRuleLink', () => {
  test('returns the link of the rule whose message is the error', () => {
    expect(findValidationRuleLink(pregnancyRule.message, [pregnancyRule])).toEqual({
      text: 'Back to our homepage',
      url: 'https://www.example.com/',
    });
  });

  test('returns nothing without an error, a matching rule, or both link fields', () => {
    expect(findValidationRuleLink(null, [pregnancyRule])).toBeNull();
    expect(findValidationRuleLink('Another error', [pregnancyRule])).toBeNull();
    expect(findValidationRuleLink(pregnancyRule.message, [{ ...pregnancyRule, linkUrl: undefined }])).toBeNull();
    expect(findValidationRuleLink(pregnancyRule.message, [{ ...pregnancyRule, linkText: ' ' }])).toBeNull();
    expect(findValidationRuleLink(pregnancyRule.message, [{ ...pregnancyRule, linkUrl: 'javascript:x' }])).toBeNull();
  });

  test('matches a localized message and uses the localized link text', () => {
    const display = [{ ...pregnancyRule, message: 'No podemos tratarle.', linkText: 'Volver al inicio' }];
    expect(findValidationRuleLink('No podemos tratarle.', [pregnancyRule], display)).toEqual({
      text: 'Volver al inicio',
      url: 'https://www.example.com/',
    });
  });
});

describe('BlockRenderer', () => {
  let root: Root | null = null;
  let container: HTMLDivElement | null = null;
  afterEach(() => {
    act(() => root?.unmount());
    container?.remove();
    root = null;
  });

  const block: BlockData = {
    type: 'radio',
    uuid: 'b-pregnant',
    fieldName: 'pregnant',
    label: 'Are you pregnant?',
    options: [
      { id: 'no', label: 'No', value: 'No' },
      { id: 'yes', label: 'Yes', value: 'Yes' },
    ],
    validationRules: [pregnancyRule],
  } as BlockData;
  const survey = { rootNode: { type: 'section', uuid: 'root', items: [block] } };

  function mount(error?: string) {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() =>
      root!.render(
        <SurveyFormProvider surveyData={survey as any}>
          <BlockRenderer block={block} value="Yes" onChange={() => {}} error={error} />
        </SurveyFormProvider>,
      ),
    );
  }

  test('shows the rule link under the failing message', () => {
    mount(pregnancyRule.message);
    const link = container!.querySelector<HTMLAnchorElement>('a[data-validation-link]');
    expect(link?.textContent).toBe('Back to our homepage');
    expect(link?.getAttribute('href')).toBe('https://www.example.com/');
    expect(link?.getAttribute('target')).toBe('_top');
  });

  test('shows no link while the answer is valid', () => {
    mount(undefined);
    expect(container!.querySelector('a[data-validation-link]')).toBeNull();
  });
});
