import { useMemo, useState } from "react";
import { Check, ChevronsUpDown, MapPin, X, Globe, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useRegions } from "@/hooks/useRegions";

export interface AreasComboboxValue {
  servesAllCountry: boolean;
  regionIds: string[];
  cityIds: string[];
}

interface Props {
  value: AreasComboboxValue;
  onChange: (v: AreasComboboxValue) => void;
  placeholder?: string;
  /** When true, hides "All country" and cities — regions only (used for audience targeting). */
  regionsOnly?: boolean;
  /** Keep the picker inside the form rather than opening an overlay. */
  inline?: boolean;
}

/**
 * Multi-select combobox with Hebrew-friendly substring search.
 * We handle filtering manually (not cmdk's built-in scoring) so small
 * settlements like "בר יוחאי" are actually findable.
 */
export function AreasCombobox({
  value,
  onChange,
  placeholder = "חפש או בחר אזור / עיר / יישוב...",
  regionsOnly = false,
  inline = false,
}: Props) {
  const { regions, cities, regionById, cityById, loading } = useRegions();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"regions" | "cities">("regions");

  const norm = (s: string) => s.replace(/["'׳״]/g, "").replace(/\s+/g, " ").trim();
  const q = norm(query).toLowerCase();

  const filteredRegions = useMemo(() => {
    if (!q) return regions;
    return regions.filter((r) => norm(r.name_he).toLowerCase().includes(q));
  }, [regions, q]);

  const filteredCities = useMemo(() => {
    if (regionsOnly) return [];
    if (!q) return cities.slice(0, 40); // don't dump all 600 on open
    return cities.filter((c) => {
      const name = norm(c.name_he).toLowerCase();
      const region = regionById(c.region_id)?.name_he ?? "";
      return name.includes(q) || norm(region).toLowerCase().includes(q);
    });
  }, [cities, q, regionById, regionsOnly]);

  const showAllCountry = !regionsOnly && (!q || "כל הארץ".includes(q));

  const selectedChips = useMemo(() => {
    if (value.servesAllCountry) {
      return [{ id: "all", label: "כל הארץ", type: "all" as const }];
    }
    const r = value.regionIds
      .map((id) => regionById(id))
      .filter(Boolean)
      .map((r) => ({ id: r!.id, label: r!.name_he, type: "region" as const }));
    const c = value.cityIds
      .map((id) => cityById(id))
      .filter(Boolean)
      .map((c) => ({ id: c!.id, label: c!.name_he, type: "city" as const }));
    return [...r, ...c];
  }, [value, regionById, cityById]);

  const toggleAll = () => {
    onChange({ servesAllCountry: !value.servesAllCountry, regionIds: [], cityIds: [] });
  };
  const toggleRegion = (id: string) => {
    const next = value.regionIds.includes(id)
      ? value.regionIds.filter((x) => x !== id)
      : [...value.regionIds, id];
    onChange({ ...value, servesAllCountry: false, regionIds: next });
  };
  const toggleCity = (id: string) => {
    const next = value.cityIds.includes(id)
      ? value.cityIds.filter((x) => x !== id)
      : [...value.cityIds, id];
    onChange({ ...value, servesAllCountry: false, cityIds: next });
  };
  const removeChip = (chip: { id: string; type: "all" | "region" | "city" }) => {
    if (chip.type === "all") onChange({ servesAllCountry: false, regionIds: [], cityIds: [] });
    if (chip.type === "region") toggleRegion(chip.id);
    if (chip.type === "city") toggleCity(chip.id);
  };

  const noResults =
    q.length > 0 && filteredRegions.length === 0 && filteredCities.length === 0 && !showAllCountry;

  const showRegions = !inline || regionsOnly || !!q || tab === "regions";
  const showCities = !regionsOnly && (!inline || !!q || tab === "cities");
  const optionClass = "w-full min-h-11 flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg text-start tracking-normal hover:bg-[#F4F6F5] aria-pressed:bg-[#EEF4EF]";
  const check = (active: boolean) => <span aria-hidden="true" className={cn(
    "w-5 h-5 shrink-0 rounded-md border grid place-items-center",
    active ? "bg-[#0E6B5A] border-[#0E6B5A] text-white" : "border-[#C9D5CE]"
  )}>{active && <Check className="w-3.5 h-3.5" />}</span>;

  const pickerContent = (
    <div dir="rtl" className={cn("flex min-h-0 flex-col rounded-xl text-start tracking-normal", inline && "border border-[#E2E7E3] bg-white")}
      style={{ wordSpacing: "normal", letterSpacing: "normal", ...(inline ? {} : { maxHeight: "min(60dvh, var(--radix-popover-content-available-height))" }) }}>
      <div className="shrink-0 flex items-center gap-2 px-3 py-2 border-b border-[#E2E7E3]">
        <Search className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
        <input
          autoFocus={!inline}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="חיפוש עיר או אזור"
          aria-label="חיפוש אזור או יישוב"
          className="flex-1 min-w-0 h-10 bg-transparent outline-none text-base text-start tracking-normal placeholder:text-[#9CA3AF]"
          style={{wordSpacing:"normal"}}
          dir="rtl"
        />
        {query && <button type="button" onClick={() => setQuery("")} className="p-2 text-muted-foreground" aria-label="נקה חיפוש"><X className="h-4 w-4" /></button>}
      </div>
      {inline && !regionsOnly && !q && (
        <div className="grid grid-cols-2 gap-1 p-2 shrink-0" role="group" aria-label="סוג אזור שירות">
          <button type="button" aria-pressed={tab === "regions"} onClick={() => setTab("regions")}
            className={cn("min-h-10 rounded-lg text-sm font-bold text-center", tab === "regions" ? "bg-[#E7F0EA] text-[#0E6B5A]" : "text-muted-foreground")}>אזורים</button>
          <button type="button" aria-pressed={tab === "cities"} onClick={() => setTab("cities")}
            className={cn("min-h-10 rounded-lg text-sm font-bold text-center", tab === "cities" ? "bg-[#E7F0EA] text-[#0E6B5A]" : "text-muted-foreground")}>ערים ויישובים</button>
        </div>
      )}
      <div className={cn("overflow-y-auto overscroll-contain min-h-0 flex-1 p-2", inline && "max-h-[18rem]")} aria-label="אזורי שירות לבחירה">
        {loading && <p role="status" className="p-3 text-sm text-muted-foreground">טוען אזורי שירות…</p>}
        {!loading && showAllCountry && (
          <button type="button" onClick={toggleAll} aria-pressed={value.servesAllCountry}
            className={optionClass + " mb-1 border border-[#E2E7E3]"}>
            <Globe className="h-4 w-4 shrink-0 text-[#0E6B5A]" aria-hidden="true" />
            <span className="flex-1 min-w-0 text-start whitespace-normal">כל הארץ</span>{check(value.servesAllCountry)}
          </button>
        )}
        {!loading && showRegions && filteredRegions.length > 0 && (
          <div>
            {(!inline || !!q) && <div className="px-2 pt-2 pb-1 text-xs font-bold text-muted-foreground">אזורים</div>}
            {filteredRegions.map(r => {
              const active = !value.servesAllCountry && value.regionIds.includes(r.id);
              return <button key={r.id} type="button" aria-pressed={active} onClick={() => toggleRegion(r.id)} className={optionClass}>
                <span className="flex-1 min-w-0 text-start whitespace-normal">{r.name_he}</span>{check(active)}
              </button>;
            })}
          </div>
        )}
        {!loading && showCities && filteredCities.length > 0 && (
          <div>
            {(!inline || !!q) && <div className="px-2 pt-2 pb-1 text-xs font-bold text-muted-foreground">ערים ויישובים</div>}
            {filteredCities.map(c => {
              const region = regionById(c.region_id);
              const active = !value.servesAllCountry && value.cityIds.includes(c.id);
              return <button key={c.id} type="button" aria-pressed={active} onClick={() => toggleCity(c.id)} className={optionClass}>
                <span className="flex-1 min-w-0 text-start whitespace-normal">
                  <span className="block">{c.name_he}</span>
                  {region && <span className="block text-xs font-normal text-muted-foreground">{region.name_he}</span>}
                </span>{check(active)}
              </button>;
            })}
            {!q && cities.length > filteredCities.length && <p className="px-2 py-2 text-xs text-muted-foreground">חפשו לפי שם היישוב כדי להציג תוצאות נוספות.</p>}
          </div>
        )}
        {!loading && noResults && <p className="px-3 py-5 text-center text-sm text-muted-foreground">לא נמצאו תוצאות. נסו שם אחר או אזור רחב יותר.</p>}
      </div>
      {!inline && (
        <div className="border-t border-[#E2E7E3] p-2 shrink-0">
          <button type="button" onClick={() => setOpen(false)} className="w-full min-h-11 rounded-lg bg-[#0E6B5A] text-white text-sm font-bold text-center tracking-normal">
            סיום{selectedChips.length > 0 ? ` · ${selectedChips.length} נבחרו` : ""}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-3" dir="rtl" style={{wordSpacing:"normal",letterSpacing:"normal"}}>
      {inline ? pickerContent : (
        <Popover open={open} onOpenChange={(v) => { setOpen(v); if (!v) setQuery(""); }}>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" role="combobox" aria-expanded={open}
              className="w-full min-h-11 rounded-xl justify-between font-medium text-start tracking-normal" disabled={loading}>
              <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
                <MapPin className="h-4 w-4 shrink-0 text-[#0E6B5A]" aria-hidden="true" />
                <span className="min-w-0 whitespace-normal text-start">
                  {value.servesAllCountry ? "כל הארץ" : selectedChips.length > 0 ? `${selectedChips.length} ${regionsOnly ? "אזורי יעד נבחרו" : "אזורי שירות נבחרו"}` : placeholder}
                </span>
              </span>
              <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" aria-hidden="true" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[var(--radix-popover-trigger-width)] max-w-[calc(100vw-24px)] p-0 z-50 bg-popover overflow-hidden"
            align="start" dir="rtl" avoidCollisions collisionPadding={{top:12,bottom:24,left:8,right:8}}>
            {pickerContent}
          </PopoverContent>
        </Popover>
      )}
      {selectedChips.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedChips.map((chip) => (
            <span
              key={`${chip.type}-${chip.id}`}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold",
                chip.type === "all"
                  ? "bg-[#F4F6FA] text-[#1F2937]"
                  : chip.type === "region"
                    ? "bg-[#E7F0EA] text-[#0E6B5A]"
                    : "bg-white text-[#1F2937] border border-[#ECEEF2]",
              )}
            >
              {chip.label}
              <button
                type="button"
                onClick={() => removeChip(chip)}
                className="p-0.5 hover:text-destructive"
                aria-label={`הסר ${chip.label}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
