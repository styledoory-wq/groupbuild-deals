import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { OfferRevenueForecast } from "./OfferRevenueForecast";
import { GrowingOfferTextarea, OfferDateField } from "./OfferFormFields";

const tiers = [
  {minParticipants:"1",maxParticipants:"1",discounted_price:"5700",discount_percentage:""},
  {minParticipants:"2",maxParticipants:"3",discounted_price:"5500",discount_percentage:""},
  {minParticipants:"4",maxParticipants:"",discounted_price:"5000",discount_percentage:""},
];

describe("supplier offer tools", () => {
  it("starts from saved plan interest and recalculates commission when count or scenario changes", () => {
    render(<OfferRevenueForecast listingType="group_buy" offerType="price_comparison" basePrice="6000" tiers={tiers} planPreference="premium" />);
    expect(screen.getByText(/מסלול פרימיום · עמלה מוצעת 1%/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", {name:/תחזית הכנסה לספק/}));
    fireEvent.change(screen.getByLabelText("מספר עסקאות שייסגרו בתרחיש"), {target:{value:"4"}});
    expect(screen.getByText(/19,800\.00/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", {name:/חינם/}));
    expect(screen.getByText(/19,000\.00/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("מספר עסקאות שייסגרו בתרחיש"), {target:{value:"0"}});
    expect(screen.getByRole("status")).toHaveTextContent("הזינו מחיר תקין");
  });
  it("formats and clears a native date without changing the stored ISO value", () => {
    function Form() {
      const [date,setDate] = useState("2027-08-31");
      return <OfferDateField label="תאריך אחרון להצטרפות" min="2027-01-02" value={date} onChange={setDate}/>;
    }
    render(<Form/>);
    expect(screen.getByText("31/08/2027")).toBeInTheDocument();
    const input = screen.getByLabelText("תאריך אחרון להצטרפות");
    expect(input).toHaveValue("2027-08-31");
    fireEvent.change(input, {target:{value:"2027-09-15"}});
    expect(screen.getByText("15/09/2027")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", {name:"נקה תאריך אחרון להצטרפות"}));
    expect(input).toHaveValue("");
  });
  it("preserves multiple lines of terms and handles editing", () => {
    const initial = "מדידה בבית הלקוח\nדלת כניסה\nמשקוף תואם\nאחריות";
    function Form() {
      const [value,setValue] = useState(initial);
      return <GrowingOfferTextarea label="מה כלול" value={value} onChange={setValue} placeholder="תנאים"/>;
    }
    render(<Form/>);
    const text = screen.getByLabelText("מה כלול");
    expect(text).toHaveValue(initial);
    fireEvent.change(text, {target:{value:initial+"\nהתקנה"}});
    expect(text).toHaveValue(initial+"\nהתקנה");
  });
});
