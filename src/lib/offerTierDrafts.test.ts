import { describe, expect, it } from "vitest";
import { appendTier, autoTierRanges, convertTierMode, createTier, removeTier, recommendedTiers, restoreTiers, serializeTierDrafts, updateTier, validateTierDrafts } from "./offerTierDrafts";

describe("supplier tier editor",()=>{
  it("starts at a real minimum and calculates every upper bound as thresholds change",()=>{
    let rows=[createTier({discount_percentage:"10"})];
    expect(rows[0].minParticipants).toBe("1");
    rows=appendTier(rows);
    expect(rows.map(r=>[r.minParticipants,r.maxParticipants])).toEqual([["1","1"],["2",""]]);
    rows=updateTier(rows,rows[1].id,{minParticipants:"5",discount_percentage:"15"});
    rows=appendTier(rows);
    rows=updateTier(rows,rows[2].id,{minParticipants:"10",discount_percentage:"20"});
    expect(rows.map(r=>[r.minParticipants,r.maxParticipants])).toEqual([["1","4"],["5","9"],["10",""]]);
    expect(serializeTierDrafts(rows,"percentage","1200")).toEqual([
      {minParticipants:1,maxParticipants:4,discount_percentage:10,label:null},
      {minParticipants:5,maxParticipants:9,discount_percentage:15,label:null},
      {minParticipants:10,maxParticipants:null,discount_percentage:20,label:null}
    ]);
    rows=removeTier(rows,rows[1].id);
    expect(rows[0].maxParticipants).toBe("9");
    expect(rows[1].maxParticipants).toBe("");
  });
  it("converts percentages to prices and back without losing thresholds or prices",()=>{
    const rows=autoTierRanges([createTier({discount_percentage:"10"}),createTier({minParticipants:"5",discount_percentage:"20"})]);
    const prices=convertTierMode(rows,"percentage","price_comparison","1200");
    expect(prices.map(r=>r.discounted_price)).toEqual(["1080","960"]);
    const back=convertTierMode(prices,"price_comparison","percentage","1200");
    expect(back.map(r=>r.discount_percentage)).toEqual(["10","20"]);
    expect(back.map(r=>r.minParticipants)).toEqual(["1","5"]);
    const invalidBase=convertTierMode(prices,"price_comparison","percentage","");
    expect(invalidBase[0].discounted_price).toBe("1080");
  });
  it("reports the actual invalid row rather than a generic missing first tier",()=>{
    const rows=autoTierRanges([createTier({discount_percentage:"10"}),createTier({minParticipants:"5",discount_percentage:""})]);
    expect(validateTierDrafts(rows,"percentage","1200")).toEqual([{index:1,field:"value",message:"הזינו אחוז הנחה בין 1 ל-100"}]);
    expect(serializeTierDrafts(rows,"percentage","1200")).toBeNull();
    const reversed=updateTier(rows,rows[1].id,{minParticipants:"1",discount_percentage:"5"});
    expect(validateTierDrafts(reversed,"percentage","1200")).toEqual(expect.arrayContaining([expect.objectContaining({index:1,field:"minimum"}),expect.objectContaining({index:1,field:"value"})]));
  });
  it("rejects rising prices and original-price duplication",()=>{
    const rows=autoTierRanges([createTier({discounted_price:"1100"}),createTier({minParticipants:"5",discounted_price:"1150"})]);
    expect(validateTierDrafts(rows,"price_comparison","1200")[0]).toMatchObject({index:1,field:"value"});
    expect(validateTierDrafts([createTier({discounted_price:"1200"})],"price_comparison","1200")[0]).toMatchObject({index:0,field:"value"});
  });
  it("does not silently change saved legacy limits; offers explicit normalization",()=>{
    const rows=restoreTiers([{minParticipants:1,maxParticipants:2,discounted_price:1100},{minParticipants:5,maxParticipants:12,discounted_price:1000}]);
    expect(rows[0].maxParticipants).toBe("2");
    expect(validateTierDrafts(rows,"price_comparison","1200")[0]).toMatchObject({index:0,field:"range"});
    const fixed=autoTierRanges(rows);
    expect(fixed.map(r=>r.maxParticipants)).toEqual(["4","12"]);
    expect(validateTierDrafts(fixed,"price_comparison","1200")).toEqual([]);
    expect(appendTier(fixed)[2].minParticipants).toBe("13");
  });
  it("prefills suggested values only when the supplier explicitly chooses the template",()=>{
    const rows=recommendedTiers("price_comparison","1200");
    expect(rows.map(r=>[r.minParticipants,r.discounted_price])).toEqual([["2","1140"],["5","1080"],["10","1020"]]);
  });
});
