import type { ValidationRule } from '../types';

export interface ValidationRuleLink {
  text: string;
  url: string;
}

/** Accepts http(s) addresses and same-site paths; anything else (javascript:, data:) is dropped. */
export function safeLinkUrl(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  return null;
}

/**
 * Finds the link of the rule whose message is the field's current error.
 * `rules` are the rules as saved; `displayRules` the same rules localized for display,
 * so an error raised with either message still finds its link.
 */
export function findValidationRuleLink(
  error: string | null | undefined,
  rules: ValidationRule[] | undefined,
  displayRules?: ValidationRule[],
): ValidationRuleLink | null {
  if (!error || !Array.isArray(rules)) return null;
  for (let i = 0; i < rules.length; i++) {
    const rule = rules[i];
    const display = displayRules?.[i] ?? rule;
    if (rule?.message !== error && display?.message !== error) continue;
    const text = (display?.linkText ?? rule?.linkText)?.trim();
    const url = safeLinkUrl(rule?.linkUrl);
    if (text && url) return { text, url };
  }
  return null;
}
