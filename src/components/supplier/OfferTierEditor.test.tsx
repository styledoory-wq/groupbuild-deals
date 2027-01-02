import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe,expect,it } from "vitest";
import { OfferTierEditor } from "./OfferTierEditor";
import { appendTier, autoTierRanges, convertTierMode, createTier, removeTier, recommendedTiers, updateTier, validateTierDrafts } from "@/lib/offerTierDrafts";
import type { OfferType } from "@/lib/offerPricing";

function Harness() {
 const [rows,setRows]=useState(()=>[createTier()]);
 const [mode,setMode]=useState<OfferType>("percentage");
 const [touched,setTouched]=useState<string[]>([]);
 return <>
  <button onClick={()=>{const next=mode==="percentage"?"price_comparison":"percentage";setRows(prev=>convertTierMode(prev,mode,next,"1200"));setMode(next);}}>החלף תצוגה</button>
  <OfferTierEditor rows={rows} mode={mode} basePrice="1200" issues={validateTierDrafts(rows,mode,"1200")}
    showError={key=>touched.includes(key)} onBlur={key=>setTouched(prev=>[...prev,key])}
    onChange={(id,patch)=>setRows(prev=>updateTier(prev,id,patch))}
    onAdd={()=>setRows(appendTier)} onRemove={id=>setRows(prev=>removeTier(prev,id))}
    onNormalize={()=>setRows(autoTierRanges)} onTemplate={()=>setRows(recommendedTiers(mode,"1200"))} />
 </>;
}

describe("inline offer tier editing",()=>{
  it("shows real minimum and all fields directly; updates price and range in real time",()=>{
    render(<Harness/>);
    expect(screen.getByLabelText("מדרגה 1: החל מ- משתתפים")).toHaveValue(1);
    const first=screen.getByLabelText("מדרגה 1: אחוז הנחה");
    expect(first).toHaveValue(null);
    fireEvent.change(first,{target:{value:"10"}});
    expect(screen.getByText(/1,080\.00/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:"הוסף מדרגת מחיר"}));
    expect(screen.getByLabelText("מדרגה 2: החל מ- משתתפים")).toHaveValue(2);
    fireEvent.change(screen.getByLabelText("מדרגה 2: החל מ- משתתפים"),{target:{value:"5"}});
    expect(screen.getByText("1–4")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("מדרגה 2: אחוז הנחה"),{target:{value:"20"}});
    expect(screen.getByText(/960\.00/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:"החלף תצוגה"}));
    expect(screen.getByLabelText("מדרגה 1: מחיר ללקוח")).toHaveValue(1080);
    expect(screen.getByLabelText("מדרגה 2: מחיר ללקוח")).toHaveValue(960);
    expect(screen.getByText("כל המדרגות תקינות")).toBeInTheDocument();
  });
  it("gives an exact error below the invalid field",()=>{
    render(<Harness/>);
    const input=screen.getByLabelText("מדרגה 1: אחוז הנחה");
    fireEvent.blur(input);
    expect(input).toHaveAttribute("aria-invalid","true");
    expect(screen.getByText("הזינו אחוז הנחה בין 1 ל-100")).toBeInTheDocument();
  });
});
