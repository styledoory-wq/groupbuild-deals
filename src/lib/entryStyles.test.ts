// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { waitForEntryStyles } from "./entryStyles";

function entryStyle() {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.media = "print";
  link.setAttribute("data-gb-entry-style", "");
  document.head.append(link);
  return link;
}

afterEach(() => document.querySelectorAll("[data-gb-entry-style]").forEach(link => link.remove()));

describe("entry styles", () => {
  it("does not block development without an entry link", async () => {
    await expect(waitForEntryStyles()).resolves.toBeUndefined();
  });
  it("keeps boot visible until the stylesheet loads", async () => {
    const link = entryStyle();
    let ready = false;
    const promise = waitForEntryStyles().then(() => { ready = true; });
    await Promise.resolve();
    expect(ready).toBe(false);
    link.dispatchEvent(new Event("load"));
    await promise;
    expect(link.media).toBe("all");
    expect(ready).toBe(true);
  });
  it("reports a failed stylesheet without mounting unstyled content", async () => {
    const link = entryStyle();
    const promise = waitForEntryStyles();
    link.dispatchEvent(new Event("error"));
    await expect(promise).rejects.toThrow("Entry stylesheet could not load");
  });
  it("bounds an entry stylesheet that never emits a load or error event", async () => {
    vi.useFakeTimers();
    try {
      const link = entryStyle();
      const assertion = expect(waitForEntryStyles(document, 100)).rejects.toThrow("Entry stylesheet could not load");
      await vi.advanceTimersByTimeAsync(100);
      await assertion;
      expect(vi.getTimerCount()).toBe(0);
      link.dispatchEvent(new Event("load"));
      expect(link.media).toBe("print");
    } finally { vi.useRealTimers(); }
  });
});
