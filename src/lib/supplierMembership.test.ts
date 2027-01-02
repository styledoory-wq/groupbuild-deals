import { describe, expect, it } from "vitest";
import { canShowSupplierPricing, parseMembershipStatus } from "./supplierMembership";

describe("membership release safeguards", () => {
  it("shows pricing only on the full non-native web build", () => {
    expect(canShowSupplierPricing("web",false)).toBe(true);
    expect(canShowSupplierPricing("web",true)).toBe(false);
    expect(canShowSupplierPricing("suppliers",false)).toBe(false);
    expect(canShowSupplierPricing("suppliers",true)).toBe(false);
    expect(canShowSupplierPricing("residents",false)).toBe(false);
  });
  it("rejects preferences and malformed entitlement responses", () => {
    expect(() => parseMembershipStatus({plan:"premium"})).toThrow();
    expect(() => parseMembershipStatus({state:"trial",plan:"premium",source:"web",ends_at:"2027-02-01"})).toThrow();
    expect(() => parseMembershipStatus({state:"active",plan:"premium",source:"web",ends_at:"bad"})).toThrow();
    expect(parseMembershipStatus({state:"prelaunch",plan:null})).toEqual({state:"prelaunch",plan:null});
    expect(parseMembershipStatus({state:"trial",plan:"premium",source:"launch_trial",ends_at:"2027-02-01T00:00:00Z"}).plan).toBe("premium");
  });
});
