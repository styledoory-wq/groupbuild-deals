import { verifiedAmountMatches, parsePaymentAmount } from "./verifiedPaymentAmount.ts";
import { settleDepositUnpaid, type DepositRow } from "./settleDeposit.ts";
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

function assert(value: unknown, message = "assertion failed") {
  if (!value) throw new Error(message);
}
Deno.test("verified payment matches to the agora", () => {
  assert(verifiedAmountMatches(100, "100.00"));
  assert(verifiedAmountMatches(0.29, 0.29));
  assert(!verifiedAmountMatches(100, 99.99));
  assert(!verifiedAmountMatches(100, 100.01));
});
Deno.test("missing or malformed provider amount cannot approve payment", () => {
  for (const v of [null, undefined, "", " ", true, {}, NaN, Infinity, "0x64", -1, 0, 100.001, "100,00"]) {
    assert(parsePaymentAmount(v) === null);
    assert(!verifiedAmountMatches(100, v));
  }
  assert(!verifiedAmountMatches(null, 100));
  assert(!verifiedAmountMatches(0, 100));
});
function mockAdmin(rows: unknown[], error: Error | null = null) {
  let releases = 0, audits = 0;
  const client = {
    from(table: string) {
      if (table === "deposit_audit_log") return { insert: async () => { audits++; return { error: null }; } };
      return { update: () => ({ eq: () => ({ in: () => ({ select: async () => ({ data: rows, error }) }) }) }) };
    },
    rpc: async () => { releases++; return { error: null }; },
  };
  return { admin: client as unknown as SupabaseClient, counts: () => ({ releases, audits }) };
}
const dep: DepositRow = {
  id: "test", user_id: "user", deal_id: "deal", status: "pending",
  metadata: null, payment_kind: "participation_fee", amount: 100,
  platform_fee_amount: 100, payment_environment: "test", credit_amount: 30, card_amount: 70,
};
const opts = { provider: "cardcom", environment: "test", status: "failed" } as const;
Deno.test("no credit release when unpaid transition loses race", async () => {
  const m = mockAdmin([]);
  await settleDepositUnpaid(m.admin, dep, opts);
  assert(m.counts().releases === 0);
  assert(m.counts().audits === 0);
});
Deno.test("no credit release when status update errors", async () => {
  const m = mockAdmin([], new Error("database error"));
  let rejected = false;
  try { await settleDepositUnpaid(m.admin, dep, opts); } catch { rejected = true; }
  assert(rejected);
  assert(m.counts().releases === 0);
});
Deno.test("successful unpaid transition releases reserved credit", async () => {
  const m = mockAdmin([{ id: "test" }]);
  await settleDepositUnpaid(m.admin, dep, opts);
  assert(m.counts().releases === 1);
  assert(m.counts().audits === 1);
});
