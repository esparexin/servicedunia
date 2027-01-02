import {
  evaluateQuoteCctvCompatibility,
  type CctvCompatibilityCheck,
  type CctvCompatibilityInputItem,
} from './quote-compatibility.js';
import type { QuoteCompatibilityRuleDto, QuoteRuleCondition } from './schemas/quote-compatibility-rules.js';

export interface SmartQuoteRuleFinding extends CctvCompatibilityCheck {
  ruleId?: string;
  requirement: 'essential' | 'optional' | 'warning';
  recommendedQuantity?: number;
  remainingCapacity?: number;
  satisfiedByCart?: boolean;
}

function toTokens(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map((v) => String(v).trim().toLowerCase()).filter(Boolean);
  if (raw === undefined || raw === null) return [];
  const str = String(raw).trim().toLowerCase();
  return str ? [str] : [];
}

function toNumeric(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  const match = /^(\d+(?:\.\d+)?)/.exec(String(raw ?? '').trim());
  return match ? Number(match[1]) : null;
}

function matchesCondition(specs: Record<string, unknown>, cond: QuoteRuleCondition): boolean {
  const raw = specs[cond.attributeSlug];
  const tokens = toTokens(raw);
  if (cond.operator === 'exists') return tokens.length > 0;
  if (tokens.length === 0) return false;
  const expected = toTokens(cond.value);
  if (cond.operator === 'eq') return expected.some((v) => tokens.includes(v));
  if (cond.operator === 'neq') return !expected.some((v) => tokens.includes(v));
  if (cond.operator === 'in') return tokens.some((t) => expected.includes(t));
  if (cond.operator === 'not_in') return tokens.every((t) => !expected.includes(t));
  const actualNum = toNumeric(raw);
  const expNum = toNumeric(cond.value);
  if (actualNum === null || expNum === null) return false;
  return cond.operator === 'gte' ? actualNum >= expNum : actualNum <= expNum;
}

function itemMatches(item: CctvCompatibilityInputItem, cats: readonly string[], conds: readonly QuoteRuleCondition[]): boolean {
  const slugs = (item.categorySlugs || []).map((s) => s.toLowerCase());
  const catOk = cats.length === 0 || cats.some((c) => slugs.includes(c.toLowerCase()));
  if (!catOk) return false;
  const specs = item.specifications || {};
  return conds.every((c) => matchesCondition(specs, c));
}

function renderMessage(template: string, vars: Record<string, number | string>): string {
  return template.replace(/\{(qty|sourceQty|capacity|remaining|targetQty)\}/g, (_m, k) => String(vars[k] ?? ''));
}

/** Evaluates declarative Admin-configured Smart Quote compatibility rules deterministically (no eval). */
export function evaluateSmartQuoteRules(
  items: readonly CctvCompatibilityInputItem[],
  rules: readonly QuoteCompatibilityRuleDto[],
): SmartQuoteRuleFinding[] {
  const findings: SmartQuoteRuleFinding[] = [];
  const sorted = [...rules]
    .filter((r) => r.status === 'PUBLISHED')
    .sort((a, b) => b.priority - a.priority || a.name.localeCompare(b.name));

  for (const rule of sorted) {
    const matchingSources = items.filter((it) => {
      if (!itemMatches(it, rule.sourceCategorySlugs, rule.sourceConditions)) return false;
      return rule.exclusionConditions.length === 0 || !rule.exclusionConditions.some((ex) => matchesCondition(it.specifications || {}, ex));
    });
    if (matchingSources.length === 0) continue;

    const sourceQty = matchingSources.reduce((s, it) => s + Math.max(1, Math.floor(it.quantity || 1)), 0);
    const matchingTargets = items.filter((it) =>
      itemMatches(it, rule.targetCategorySlug ? [rule.targetCategorySlug] : [], rule.targetConditions),
    );
    const targetQty = matchingTargets.reduce((s, it) => s + Math.max(1, Math.floor(it.quantity || 1)), 0);

    if (rule.ruleType === 'capacity_check' && rule.capacityAttributeSlug) {
      const capPerUnit = (it: CctvCompatibilityInputItem) => toNumeric((it.specifications || {})[rule.capacityAttributeSlug!]) || 0;
      const totalCapacity = matchingSources.reduce((s, it) => s + capPerUnit(it) * Math.max(1, Math.floor(it.quantity || 1)), 0);
      if (totalCapacity <= 0 || targetQty === 0) continue;
      const remaining = totalCapacity - targetQty;
      const over = remaining < 0;
      findings.push({
        id: `rule-${rule.slug}`,
        ruleId: rule.id,
        level: over ? 'warning' : 'ok',
        requirement: over ? 'warning' : rule.requirement,
        title: rule.customerTitle,
        detail: over
          ? renderMessage(rule.customerMessage, { qty: Math.abs(remaining), sourceQty, capacity: totalCapacity, remaining, targetQty })
          : `${targetQty} of ${totalCapacity} supported slots assigned (${remaining} remaining).`,
        remainingCapacity: remaining,
        suggestedCategorySlug: over ? rule.targetCategorySlug : undefined,
      });
      continue;
    }

    if (rule.ruleType === 'compatibility_check') {
      if (matchingTargets.length === 0) continue;
      let violated = true;
      if (rule.compareAttributeSlug && rule.compareTargetAttributeSlug && rule.compareOperator) {
        violated = matchingSources.some((src) => {
          const sNum = toNumeric((src.specifications || {})[rule.compareAttributeSlug!]);
          if (sNum === null) return false;
          return matchingTargets.some((tgt) => {
            const tNum = toNumeric((tgt.specifications || {})[rule.compareTargetAttributeSlug!]);
            if (tNum === null) return false;
            if (rule.compareOperator === 'lte') return !(sNum <= tNum);
            if (rule.compareOperator === 'gte') return !(sNum >= tNum);
            return sNum !== tNum;
          });
        });
      }
      if (!violated) continue;
      findings.push({
        id: `rule-${rule.slug}`,
        ruleId: rule.id,
        level: 'warning',
        requirement: 'warning',
        title: rule.customerTitle,
        detail: renderMessage(rule.customerMessage, { qty: sourceQty, sourceQty, capacity: targetQty, remaining: 0, targetQty }),
        suggestedCategorySlug: rule.targetCategorySlug,
      });
      continue;
    }

    if (targetQty > 0) continue;
    const neededQty = rule.quantityMode === 'fixed'
      ? rule.quantityMin
      : Math.max(rule.quantityMin, Math.ceil(sourceQty * rule.quantityRatio));
    findings.push({
      id: `rule-${rule.slug}`,
      ruleId: rule.id,
      level: rule.requirement === 'warning' ? 'warning' : 'info',
      requirement: rule.requirement,
      title: rule.customerTitle,
      detail: renderMessage(rule.customerMessage, { qty: neededQty, sourceQty, capacity: 0, remaining: neededQty, targetQty }),
      recommendedQuantity: neededQty,
      suggestedCategorySlug: rule.targetCategorySlug,
      satisfiedByCart: false,
    });
  }
  return findings;
}

export type QuoteRuleEvaluationMode = 'loading' | 'error' | 'configured' | 'legacy_fallback';

export interface SmartQuoteEvaluationResult {
  mode: QuoteRuleEvaluationMode;
  findings: SmartQuoteRuleFinding[];
  hasLegacyCctvItems: boolean;
}

/**
 * Single SSOT resolver distinguishing loading, API error, configured Admin rules
 * (even when disabled/deleted/empty), and genuinely uninitialized empty DB fallback.
 */
export function resolveSmartQuoteFindings(input: {
  items: readonly CctvCompatibilityInputItem[];
  rulesStatus: 'loading' | 'ready' | 'error';
  rules: readonly QuoteCompatibilityRuleDto[];
  rulesConfigured: boolean;
}): SmartQuoteEvaluationResult {
  if (input.rulesStatus === 'loading') {
    return { mode: 'loading', findings: [], hasLegacyCctvItems: false };
  }
  if (input.rulesStatus === 'error') {
    return { mode: 'error', findings: [], hasLegacyCctvItems: false };
  }
  if (input.rulesConfigured) {
    return {
      mode: 'configured',
      findings: evaluateSmartQuoteRules(input.items, input.rules),
      hasLegacyCctvItems: false,
    };
  }
  const legacy = evaluateQuoteCctvCompatibility(input.items);
  return {
    mode: 'legacy_fallback',
    hasLegacyCctvItems: legacy.hasCctvItems,
    findings: legacy.hasCctvItems
      ? legacy.checks.map((c) => ({
          ...c,
          requirement: c.level === 'warning' ? 'warning' : 'optional',
        }))
      : [],
  };
}
