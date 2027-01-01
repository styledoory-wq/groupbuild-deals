import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { AreasCombobox, type AreasComboboxValue } from "./AreasCombobox";

vi.mock("@/hooks/useRegions", () => ({
  useRegions: () => {
    const regions = [{id:"north", name_he:"צפון"}, {id:"galilee", name_he:"גליל עליון"}];
    const cities = [{id:"bar", name_he:"בר יוחאי", region_id:"galilee"}];
    return {regions, cities, regionById:(id:string) => regions.find(r => r.id === id),
      cityById:(id:string) => cities.find(c => c.id === id), loading:false};
  },
}));

function Form() {
  const [value, setValue] = useState<AreasComboboxValue>({servesAllCountry:false,regionIds:[],cityIds:[]});
  return <AreasCombobox inline value={value} onChange={setValue} />;
}

afterEach(cleanup);
describe("inline service area picker", () => {
  it("shows regions without opening a popover and keeps selected regions when choosing cities", () => {
    render(<Form />);
    fireEvent.click(screen.getByRole("button",{name:"גליל עליון",exact:true}));
    expect(screen.getByRole("button",{name:"גליל עליון",exact:true})).toHaveAttribute("aria-pressed","true");
    fireEvent.click(screen.getByRole("button",{name:"ערים ויישובים",exact:true}));
    fireEvent.click(screen.getByRole("button",{name:/בר יוחאי/}));
    expect(screen.getByRole("button",{name:"הסר גליל עליון"})).toBeInTheDocument();
    expect(screen.getByRole("button",{name:"הסר בר יוחאי"})).toBeInTheDocument();
  });
  it("searches both types and supports nationwide coverage", () => {
    render(<Form />);
    fireEvent.change(screen.getByRole("textbox",{name:"חיפוש אזור או יישוב"}),{target:{value:"בר יוחאי"}});
    expect(screen.getByRole("button",{name:/בר יוחאי/})).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:"נקה חיפוש"}));
    fireEvent.click(screen.getByRole("button",{name:"כל הארץ",exact:true}));
    expect(screen.getByRole("button",{name:"כל הארץ",exact:true})).toHaveAttribute("aria-pressed","true");
  });
});
