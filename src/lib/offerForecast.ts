import type { OfferType } from "./offerPricing";
import { SUPPLIER_PLANS, type SupplierPlanId } from "./supplierPlans";

type TierInput = {
  minParticipants: string;
  maxParticipants: string;
  discount_percentage: string;
  discounted_price: string;
};

const numeric = (value: string) => value.trim() === "" ? NaN : Number(value);
const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export function getTierSavings(type: OfferType, baseInput: string, tier: TierInput) {
  const base = numeric(baseInput);
  if (!Number.isFinite(base) || base <= 0 || base > 1_000_000_000) return null;
  const percent = numeric(tier.discount_percentage);
  const price = type === "percentage"
    ? (Number.isFinite(percent) && percent >= 1 && percent <= 100 ? roundMoney(base * (1 - percent / 100)) : NaN)
    : numeric(tier.discounted_price);
  if (!Number.isFinite(price) || price < 0 || price >= base || (type !== "percentage" && price === 0)) return null;
  const savings = roundMoney(base - price);
  return { price: roundMoney(price), savings, discountPercent: type === "percentage" ? percent : (base - price) / base * 100 };
}

export function tierParticipantLabel(tier: Pick<TierInput, "minParticipants" | "maxParticipants">) {
  const min = numeric(tier.minParticipants);
  const max = numeric(tier.maxParticipants);
  if (!Number.isSafeInteger(min) || min < 1) return "טרם הוגדר";
  if (tier.maxParticipants.trim() === "") return `${min}+`;
  if (!Number.isSafeInteger(max) || max < min) return "טווח לא תקין";
  return min === max ? String(min) : `${min}–${max}`;
}

/** Prospective earnings only — never an invoice, entitlement or actual account charge. */
export function estimateOfferRevenue(price: number, participants: number, planId: SupplierPlanId) {
  if (!Number.isFinite(price) || price < 0 || !Number.isSafeInteger(participants) || participants < 1) return null;
  const gross = roundMoney(price * participants);
  if (!Number.isFinite(gross) || gross > 1_000_000_000) return null;
  const plan = SUPPLIER_PLANS.find(p => p.id === planId);
  if (!plan) return null;
  const commission = roundMoney(gross * plan.commission / 100);
  return { gross, commission, remaining: roundMoney(gross - commission), rate: plan.commission, monthly: plan.monthly };
}

/** Use explicit range boundaries: do not claim a price when the count fits no tier or multiple tiers. */
export function findForecastTier(tiers: TierInput[], participants: number) {
  if (!Number.isSafeInteger(participants) || participants < 1) return null;
  const matches = tiers.filter(tier => {
    const min = numeric(tier.minParticipants);
    const max = tier.maxParticipants.trim() === "" ? Infinity : numeric(tier.maxParticipants);
    return Number.isSafeInteger(min) && min >= 1 && (max === Infinity || (Number.isSafeInteger(max) && max >= min)) && participants >= min && participants <= max;
  });
  return matches.length === 1 ? matches[0] : null;
}
