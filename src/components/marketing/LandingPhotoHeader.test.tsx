import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { LocaleProvider, LANGUAGE_KEY } from "@/lib/i18n/LocaleProvider";
import { LandingPhotoHeader } from "./LandingPhotoHeader";

afterEach(() => {
  cleanup();
  localStorage.removeItem(LANGUAGE_KEY);
  document.documentElement.lang = "he";
  document.documentElement.dir = "rtl";
});

describe("landing header", () => {
  for (const role of ["resident", "supplier"] as const) {
    it(`shows language choice without opening the ${role} menu`, () => {
      localStorage.removeItem(LANGUAGE_KEY);
      render(<MemoryRouter><LocaleProvider><LandingPhotoHeader signedIn={false} role={role} onIntent={vi.fn()}/><main>Outside</main></LocaleProvider></MemoryRouter>);
      const select = screen.getByRole("combobox");
      expect(select).toBeEnabled();
      expect(select.closest("label")).toBeVisible();
      expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
      fireEvent.change(select, { target: { value: "en" } });
      expect(document.documentElement.dir).toBe("ltr");
      expect(localStorage.getItem(LANGUAGE_KEY)).toBe("en");
      fireEvent.change(select, { target: { value: "ar" } });
      expect(document.documentElement.dir).toBe("rtl");
      fireEvent.click(screen.getByRole("button"));
      expect(screen.getByRole("navigation")).toBeVisible();
      expect(screen.getAllByRole("combobox")).toHaveLength(1);
      fireEvent.keyDown(document, { key: "Escape" });
      expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
      expect(screen.getByRole("button")).toHaveFocus();
      fireEvent.click(screen.getByRole("button"));
      fireEvent.pointerDown(screen.getByText("Outside"));
      expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    });
  }
});
