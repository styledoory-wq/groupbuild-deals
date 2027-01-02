import { describe, expect, it, vi } from "vitest";
import { fetchWebBuildVersion, readBuildVersion } from "./webBuildUpdate";

describe("web build update discovery",()=>{
 it("reads only valid version markers",()=>{
   expect(readBuildVersion({version:"c7a846da-9eb7-4173-a404-68981ce99a45"})).toBe("c7a846da-9eb7-4173-a404-68981ce99a45");
   expect(readBuildVersion({version:"<html>"})).toBeNull();
   expect(readBuildVersion(null)).toBeNull();
 });
 it("checks a cache-busted URL and rejects HTML fallback without forcing reload",async()=>{
   const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify({version:"new-build-12345"}),{headers:{"content-type":"application/json"}}));
   expect(await fetchWebBuildVersion(fetcher,123)).toBe("new-build-12345");
   expect(fetcher).toHaveBeenCalledWith("/build-info.json?v=123",{cache:"no-store",credentials:"same-origin"});
   const html=vi.fn().mockResolvedValue(new Response("<html>",{headers:{"content-type":"text/html"}}));
   expect(await fetchWebBuildVersion(html)).toBeNull();
 });
});
