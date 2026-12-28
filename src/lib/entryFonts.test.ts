// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { warmEntryFonts } from "./entryFonts";
afterEach(() => vi.useRealTimers());
describe("entry font warmup", () => {
  it("finishes immediately when fonts are ready", async () => {
    const load = vi.fn().mockResolvedValue([]);
    const doc = { fonts:{load}, documentElement:{lang:"he"} } as unknown as Document;
    await warmEntryFonts(doc);
    expect(load).toHaveBeenCalledTimes(3);
  });
  it("never holds startup past the font budget", async () => {
    vi.useFakeTimers();
    const doc = { fonts:{load:()=>new Promise(()=>{})}, documentElement:{lang:"he"} } as unknown as Document;
    let completed = false;
    const promise = warmEntryFonts(doc, 250).then(()=>{ completed=true; });
    await vi.advanceTimersByTimeAsync(249);
    expect(completed).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await promise;
    expect(completed).toBe(true);
  });
  it("does not block when the font request fails", async () => {
    const doc = { fonts:{load:()=>Promise.reject(new Error("network"))}, documentElement:{lang:"he"} } as unknown as Document;
    await expect(warmEntryFonts(doc)).resolves.toBeUndefined();
  });
});
