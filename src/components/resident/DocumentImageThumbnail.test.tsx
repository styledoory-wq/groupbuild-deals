import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DocumentFileList, type DocumentItem } from "./DocumentFolderView";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe("private photo thumbnails", () => {
  it("loads only visible image files, shows the actual blob, and releases it on exit", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const create = vi.fn(() => "blob:test-photo");
    const revoke = vi.fn();
    vi.stubGlobal("URL", Object.assign(class extends URL {}, {createObjectURL:create, revokeObjectURL:revoke}));
    const photo: DocumentItem = {id:"photo",file_name:"site.jpg",category:"photos",file_size:42,created_at:"2026-01-01",cloud:false,localId:"photo"};
    const pdf: DocumentItem = {...photo,id:"pdf",file_name:"plan.pdf",category:"plans",localId:"pdf"};
    const blob = new Blob(["image"],{type:"image/jpeg"});
    const loadImage = vi.fn(async () => blob);
    const {container,unmount} = render(<DocumentFileList docs={[photo,pdf]} loading={false} searching={false} loadImage={loadImage} onOpen={vi.fn()} onRemove={vi.fn()} onAdd={vi.fn()}/>);
    await waitFor(() => expect(container.querySelector('img[src="blob:test-photo"]')).not.toBeNull());
    expect(loadImage).toHaveBeenCalledExactlyOnceWith(photo);
    expect(create).toHaveBeenCalledWith(blob);
    unmount();
    expect(revoke).toHaveBeenCalledWith("blob:test-photo");
  });
});
