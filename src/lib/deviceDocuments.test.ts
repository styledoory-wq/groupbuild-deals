import { describe, expect, it } from "vitest";
import { documentMime, mergeDocuments, type DocumentRow, type DeviceDocument } from "./deviceDocuments";
const doc: DocumentRow = {id:"a",file_name:"plan.PDF",file_size:100,category:"plans",created_at:"2026-01-01",file_url:"private/a"};
const local: DeviceDocument = { ...doc, file_size:100,ownerId:"u",key:"u:a",cloudId:"a" };
describe("document metadata", () => {
  it("merges the cloud and local copy without duplication", () => {
    expect(mergeDocuments([doc],[local])).toMatchObject([{id:"a",localId:"a",cloud:true}]);
  });
  it("retains device documents when cloud unavailable", () => {
    expect(mergeDocuments([],[local])).toMatchObject([{id:"a",localId:"a",cloud:false}]);
  });
  it("recognizes supported types without trusting browser MIME", () => {
    expect(documentMime("plan.PDF")).toBe("application/pdf");
    expect(documentMime("file.exe")).toBe("");
  });
});
