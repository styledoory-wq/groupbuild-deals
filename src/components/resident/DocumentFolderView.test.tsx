import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { DocumentFolderGrid, DocumentFileList, folderForCategory, type DocumentItem } from "./DocumentFolderView";
afterEach(cleanup);
const document: DocumentItem = {id:"a",file_name:"תוכנית.pdf",category:"plans",file_size:1024,created_at:"2026-01-01",cloud:true,localId:"a"};
describe("document folders", () => {
  it("shows empty folders and counts a synced document once", () => {
    const open = vi.fn();
    render(<DocumentFolderGrid docs={[document]} loading={false} onOpen={open}/>);
    expect(screen.getAllByRole("button")).toHaveLength(6);
    expect(screen.getByRole("button",{name:/תוכניות בנייה מסמך אחד/})).toBeVisible();
    expect(screen.getByRole("button",{name:/חוזים 0 מסמכים/})).toBeVisible();
    fireEvent.click(screen.getByRole("button",{name:/תוכניות בנייה/}));
    expect(open).toHaveBeenCalledWith("plans");
  });
  it("uses identical card and folder colors across all six folders", () => {
    render(<DocumentFolderGrid docs={[]} loading={false} onOpen={vi.fn()}/>);
    const buttons = screen.getAllByRole("button");
    expect(new Set(buttons.map(b => b.style.background)).size).toBe(1);
    expect(new Set(buttons.map(b => b.style.borderColor)).size).toBe(1);
    expect(new Set(buttons.map(b => b.querySelector<HTMLElement>('span[aria-hidden="true"] > span')?.style.background)).size).toBe(1);
  });
  it("keeps legacy categories discoverable in general documents", () => {
    expect(folderForCategory("legacy")).toBe("general");
    expect(folderForCategory("photos")).toBe("photos");
  });
  it("does not label unavailable folders empty", () => {
    render(<DocumentFolderGrid docs={[]} loading={false} incomplete onOpen={vi.fn()}/>);
    expect(screen.getAllByText("לא זמין כרגע")).toHaveLength(6);
  });
  it("keeps file deletion separate from opening the card", async () => {
    const open = vi.fn();
    const remove = vi.fn();
    render(<DocumentFileList docs={[document]} loading={false} searching={false} onOpen={open} onRemove={remove} onAdd={vi.fn()}/>);
    const menu = screen.getByRole("button", { name: "פעולות למסמך תוכנית.pdf" });
    fireEvent.keyDown(menu, { key: "Enter" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "מחיקת מסמך" }));
    expect(remove).toHaveBeenCalledWith(document);
    expect(open).not.toHaveBeenCalled();
  });
  it("opens the original document and preserves storage labels", () => {
    const open=vi.fn();
    render(<DocumentFileList docs={[document]} loading={false} searching={false} onOpen={open} onRemove={vi.fn()} onAdd={vi.fn()}/>);
    expect(screen.getByText("בענן")).toBeVisible();
    expect(screen.getByText("במכשיר")).toBeVisible();
    fireEvent.click(screen.getByRole("button",{name:/תוכנית.pdf.*בענן/}));
    expect(open).toHaveBeenCalledWith(document);
  });
});
