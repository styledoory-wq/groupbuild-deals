import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LocaleProvider, LANGUAGE_KEY, normalizeLanguage, translate, useLocale } from "./LocaleProvider";
import { LanguageSelect } from "@/components/LanguageSelect";
import { PremiumCategoryTile } from "@/components/premium/PremiumCategoryTile";

function Sample() {
  const { t, dir } = useLocale();
  return <main dir={dir}><LanguageSelect/><p>{t("הפרויקט שלי")}</p><PremiumCategoryTile title="דלתות פנים" count={2}/></main>;
}
beforeEach(()=>localStorage.removeItem(LANGUAGE_KEY));
afterEach(()=>{cleanup();localStorage.removeItem(LANGUAGE_KEY);document.documentElement.dir="rtl";document.documentElement.lang="he";});
describe("language preferences",()=>{
 it("keeps existing Hebrew behavior and supports both alternate languages immediately",()=>{
  render(<LocaleProvider><Sample/></LocaleProvider>);
  expect(screen.getByText("הפרויקט שלי")).toBeInTheDocument();
  fireEvent.change(screen.getByRole("combobox"),{target:{value:"en"}});
  expect(screen.getByText("My project")).toBeInTheDocument();
  expect(screen.getByText("Interior doors")).toBeInTheDocument();
  expect(document.documentElement.dir).toBe("ltr");
  expect(document.documentElement.lang).toBe("en");
  expect(localStorage.getItem(LANGUAGE_KEY)).toBe("en");
  fireEvent.change(screen.getByRole("combobox"),{target:{value:"ar"}});
  expect(screen.getByText("مشروعي")).toBeInTheDocument();
  expect(screen.getByText("الأبواب الداخلية")).toBeInTheDocument();
  expect(document.documentElement.dir).toBe("rtl");
 });
 it("restores choice on reload and leaves unknown content intact",()=>{
  localStorage.setItem(LANGUAGE_KEY,"ar");
  render(<LocaleProvider><Sample/></LocaleProvider>);
  expect(screen.getByRole("combobox")).toHaveValue("ar");
  expect(document.documentElement.lang).toBe("ar");
  expect(translate("en","שם ספק שלא תורגם")).toBe("שם ספק שלא תורגם");
  expect(normalizeLanguage("fr")).toBe("he");
 });
});
