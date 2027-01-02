import type { OfferTier, OfferType } from "./offerPricing";
import { getTierSavings } from "./offerForecast";

export type TierRow = {
  id: string;
  minParticipants: string;
  maxParticipants: string;
  discount_percentage: string;
  original_price: string;
  discounted_price: string;
  label: string;
};
export type TierIssue = { index: number; field: "minimum" | "value" | "range"; message: string };
const num = (s: string) => s.trim() === "" ? NaN : Number(s);
const isCount = (n: number) => Number.isInteger(n) && n >= 1 && n <= 2_147_483_647;
let sequence = 0;

export function createTier(overrides: Partial<Omit<TierRow, "id">> = {}): TierRow {
  return { id: `tier-${++sequence}`, minParticipants: "1", maxParticipants: "",
    discount_percentage: "", original_price: "", discounted_price: "", label: "", ...overrides };
}

export function restoreTiers(stored: OfferTier[]): TierRow[] {
  if (!stored.length) return [createTier()];
  return [...stored].sort((a,b) => (Number(a.minParticipants) || 0) - (Number(b.minParticipants) || 0))
    .map(t => createTier({
      minParticipants: String(t.minParticipants ?? ""), maxParticipants: t.maxParticipants == null ? "" : String(t.maxParticipants),
      discount_percentage: t.discount_percentage == null ? "" : String(t.discount_percentage),
      original_price: t.original_price == null ? "" : String(t.original_price),
      discounted_price: t.discounted_price == null ? "" : String(t.discounted_price), label: t.label ?? "",
    }));
}

/** Keep the final explicit limit from a legacy offer; all preceding ranges end just before the next threshold. */
export function autoTierRanges(rows: TierRow[], lastLimit = rows[rows.length - 1]?.maxParticipants ?? ""): TierRow[] {
  return rows.map((t,i) => {
    if (i === rows.length - 1) return {...t, maxParticipants: lastLimit};
    const current = num(t.minParticipants), next = num(rows[i+1].minParticipants);
    return {...t, maxParticipants: isCount(current) && isCount(next) && next > current ? String(next - 1) : ""};
  });
}

export function appendTier(rows: TierRow[]): TierRow[] {
  const last = rows[rows.length - 1];
  const max = last ? num(last.maxParticipants) : NaN;
  const min = last ? num(last.minParticipants) : NaN;
  const next = isCount(max) && max >= min ? max + 1 : isCount(min) ? min + 1 : NaN;
  return autoTierRanges([...rows, createTier({minParticipants: !last ? "1" : isCount(next) ? String(next) : ""})], "");
}

export function removeTier(rows: TierRow[], id: string): TierRow[] {
  if (rows.length < 2) return rows;
  return autoTierRanges(rows.filter(row => row.id !== id), rows[rows.length - 1]?.maxParticipants ?? "");
}

export function updateTier(rows: TierRow[], id: string, patch: Partial<Omit<TierRow, "id">>): TierRow[] {
  const updated = rows.map(row => row.id === id ? {
    ...row, ...patch,
    ...(patch.discount_percentage !== undefined ? {discounted_price: ""} : {}),
    ...(patch.discounted_price !== undefined ? {discount_percentage: ""} : {}),
  } : row);
  return patch.minParticipants !== undefined ? autoTierRanges(updated) : updated;
}

/** Preserve the source value on mode switch; calculate the alternative when possible instead of erasing data. */
export function convertTierMode(rows: TierRow[], current: OfferType, next: OfferType, base: string): TierRow[] {
  if (current === next) return rows;
  return rows.map(row => {
    const savings = getTierSavings(current, base, row);
    if (!savings) return row; // keep previous input, if any, so toggling back never loses it
    if (next === "percentage") {
      const existing = getTierSavings("percentage", base, row);
      return {...row, discount_percentage: existing?.price === savings.price
        ? row.discount_percentage : String(Number(savings.discountPercent.toFixed(10)))};
    }
    return {...row, discounted_price: String(savings.price)};
  });
}

export function recommendedTiers(mode: OfferType, base: string): TierRow[] {
  const rows = [2,5,10].map((min,i) => createTier({minParticipants:String(min), discount_percentage:String((i+1)*5)}));
  return autoTierRanges(mode === "percentage" ? rows : convertTierMode(rows,"percentage",mode,base));
}

export function validateTierDrafts(rows: TierRow[], mode: OfferType, baseInput: string): TierIssue[] {
  const errors: TierIssue[] = [];
  if (!rows.length) return [{index:0,field:"minimum",message:"יש להוסיף מדרגת מחיר"}];
  const base = num(baseInput);
  let previousValidValue: number | null = null;
  rows.forEach((row,i) => {
    const min = num(row.minParticipants), max = num(row.maxParticipants);
    const prev = i ? num(rows[i-1].minParticipants) : NaN;
    const next = i < rows.length-1 ? num(rows[i+1].minParticipants) : NaN;
    if (!isCount(min)) errors.push({index:i,field:"minimum",message:"הזינו מספר משתתפים שלם מ-1 ומעלה"});
    else if (i && isCount(prev) && min <= prev) errors.push({index:i,field:"minimum",message:`המספר חייב להיות גדול מ-${prev}`});
    if (row.maxParticipants !== "" && (!isCount(max) || (isCount(min) && max < min))) {
      errors.push({index:i,field:"range",message:"טווח משתתפים לא תקין"});
    } else if (i < rows.length-1 && isCount(min) && isCount(next) && next > min && max !== next-1) {
      errors.push({index:i,field:"range",message:"יש לסדר את הטווחים ברצף"});
    }
    const raw = mode === "percentage" ? row.discount_percentage : row.discounted_price;
    const amount = num(raw);
    let issue = "";
    if (mode === "percentage") {
      if (!Number.isFinite(amount) || amount < 1 || amount > 100) issue = "הזינו אחוז הנחה בין 1 ל-100";
      else if (previousValidValue != null && amount < previousValidValue) issue = "ההנחה לא יכולה להיות קטנה מהמדרגה הקודמת";
    } else {
      if (!Number.isFinite(amount) || amount <= 0) issue = "הזינו מחיר אחרי הנחה";
      else if (Number.isFinite(base) && base > 0 && amount >= base) issue = "המחיר צריך להיות נמוך מהמחיר המקורי. אפשר להתחיל את ההנחה בכמות גדולה יותר.";
      else if (previousValidValue != null && amount > previousValidValue) issue = "המחיר לא יכול לעלות במדרגה הבאה";
    }
    if (issue) errors.push({index:i,field:"value",message:issue});
    else previousValidValue = amount;
  });
  return errors;
}

export function serializeTierDrafts(rows: TierRow[], mode: OfferType, base: string): OfferTier[] | null {
  if (!(num(base)>0) || !Number.isFinite(num(base)) || validateTierDrafts(rows,mode,base).length) return null;
  return rows.map(row => ({
    minParticipants:num(row.minParticipants), maxParticipants: row.maxParticipants === "" ? null : num(row.maxParticipants),
    ...(mode === "percentage" ? {discount_percentage:num(row.discount_percentage)} : {original_price:num(base),discounted_price:num(row.discounted_price)}),
    label:row.label.trim() || null,
  }));
}

export function tierIssueKey(row: TierRow | undefined, field: TierIssue["field"]): string {
  return `offer-${row?.id ?? "tier-missing"}-${field}`;
}
