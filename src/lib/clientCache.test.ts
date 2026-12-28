import { afterEach, describe, expect, it, vi } from "vitest";
import { cachedQuery, invalidateCache, peekCachedValue, withRequestTimeout } from "./clientCache";
afterEach(() => { invalidateCache("test:"); vi.useRealTimers(); });
describe("bounded cache reads", () => {
  it("times out stalled reads and permits retry", async () => {
    vi.useFakeTimers();
    const pending = cachedQuery("test:stalled", () => new Promise<string>(() => {}));
    const rejected = expect(pending).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(15000);
    await rejected;
    await expect(cachedQuery("test:stalled", async () => "ok")).resolves.toBe("ok");
  });
  it("does not restore invalidated values from late requests", async () => {
    let finish!: (value: string) => void;
    const old = cachedQuery("test:key", () => new Promise<string>(resolve => { finish = resolve; }));
    await Promise.resolve();
    invalidateCache("test:key");
    await cachedQuery("test:key", async () => "new");
    finish("old"); await old;
    expect(peekCachedValue("test:key")).toBe("new");
  });
  it("returns normally for fast reads", async () => {
    await expect(withRequestTimeout(Promise.resolve(42))).resolves.toBe(42);
  });
});
