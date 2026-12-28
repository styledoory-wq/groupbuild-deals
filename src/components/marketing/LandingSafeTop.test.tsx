import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LandingSafeTop } from "./LandingSafeTop";
afterEach(cleanup);
describe("stable iOS safe area",()=>{
  it("does not mutate native status bar mode or page background on mount or unmount",()=>{
    const meta=document.createElement("meta");
    meta.name="apple-mobile-web-app-status-bar-style";
    meta.content="black-translucent";
    document.head.append(meta);
    const bg = document.body.style.backgroundColor;
    const {unmount}=render(<LandingSafeTop/>);
    expect(meta.content).toBe("black-translucent");
    expect(document.body.style.backgroundColor).toBe(bg);
    unmount();
    expect(meta.content).toBe("black-translucent");
    meta.remove();
  });
});
