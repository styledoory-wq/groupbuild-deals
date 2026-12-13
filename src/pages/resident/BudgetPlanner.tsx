import { useState } from "react";
import { Home, Hammer, DoorOpen, Wrench, RefreshCw, Zap, Sparkles } from "lucide-react";
import { MobileShell } from "@/components/layout/MobileShell";
import { BottomNav } from "@/components/layout/BottomNav";
import { BackHeader } from "@/components/ds";

// Budget screens are the only heavy consumers of these display fonts.
void import("@fontsource/urbanist/600.css");
void import("@fontsource/urbanist/700.css");
void import("@fontsource/urbanist/800.css");
void import("@fontsource/epilogue/400.css");
void import("@fontsource/epilogue/600.css");
void import("@fontsource/epilogue/700.css");

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BudgetResultView } from "@/components/budget/BudgetResultView";
import { BudgetAIChat } from "@/components/budget/BudgetAIChat";
import { MatchingDeals } from "@/components/budget/MatchingDeals";
import { BudgetWizard } from "@/components/budget/BudgetWizard";
import { applyWizardAnswers, getWizardQuestions, WizardAnswers } from "@/lib/budgetWizard";
import {
  Track, FinishLevel, Region, RenovationType, RoomKind, ServiceKind,
  REGION_LABELS, FINISH_LABELS, RENO_LABELS, ROOM_LABELS, SERVICES,
  SERVICE_SPECS, SERVICE_DEFAULT_QTY, ServiceSpecAnswers,
  BudgetResult, calcNewBuild, calcFullReno, calcSingleRoom, calcSingleService,
} from "@/lib/budgetPricing";

const TRACKS: { key: Track; label: string; desc: string; icon: typeof Home; tint: string; accent: string; ring: string }[] = [
  { key: "new_build",       label: "בנייה חדשה",       desc: "וילה / בית פרטי מהיסוד",          icon: Home,   tint: "#EEF4FF", accent: "#0E6B5A", ring: "rgba(14,107,90,0.18)" },
  { key: "full_renovation", label: "שיפוץ בית מלא",     desc: "שיפוץ דירה / בית קיים",            icon: Hammer, tint: "#FFF5EB", accent: "#E8742C", ring: "rgba(232,116,44,0.18)" },
  { key: "single_room",     label: "שיפוץ חדר בודד",    desc: "מטבח / אמבטיה / סלון ועוד",        icon: DoorOpen, tint: "#F0FDF4", accent: "#16A34A", ring: "rgba(22,163,74,0.18)" },
  { key: "single_service",  label: "שירות בודד",        desc: "דלתות / ריצוף / מיזוג ועוד",       icon: Wrench, tint: "#F5F3FF", accent: "#7C3AED", ring: "rgba(124,58,237,0.18)" },
];

const finishOptions: FinishLevel[] = ["basic", "standard", "premium", "luxury"];
const regionOptions: Region[] = ["north", "haifa", "sharon", "center", "jerusalem", "south"];

const FIELD_LABEL = "block text-[11.5px] font-extrabold text-muted-foreground mb-1.5 tracking-wide";
const FIELD_INPUT = "h-12 gb-premium-surface border border-border rounded-[18px] text-[14px] font-medium text-foreground text-right focus-visible:outline-none focus-visible:border-[#0E6B5A] focus-visible:ring-[3px] focus-visible:ring-[#0E6B5A]/15 transition";
const FIELD_TRIGGER = "h-12 gb-premium-surface border border-border rounded-[18px] text-[14px] font-medium text-foreground focus:outline-none focus:border-[#0E6B5A] focus:ring-[3px] focus:ring-[#0E6B5A]/15";

function FieldGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3">{children}</div>;
}

function FinishSelect({ value, onChange }: { value: FinishLevel; onChange: (v: FinishLevel) => void }) {
  return (
    <div>
      <Label className={FIELD_LABEL} style={{ fontFamily: "'Urbanist'" }}>רמת גמר</Label>
      <Select value={value} onValueChange={(v) => onChange(v as FinishLevel)}>
        <SelectTrigger className={FIELD_TRIGGER}><SelectValue /></SelectTrigger>
        <SelectContent>
          {finishOptions.map((f) => <SelectItem key={f} value={f}>{FINISH_LABELS[f]}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}
function RegionSelect({ value, onChange }: { value: Region; onChange: (v: Region) => void }) {
  return (
    <div>
      <Label className={FIELD_LABEL} style={{ fontFamily: "'Urbanist'" }}>אזור בארץ</Label>
      <Select value={value} onValueChange={(v) => onChange(v as Region)}>
        <SelectTrigger className={FIELD_TRIGGER}><SelectValue /></SelectTrigger>
        <SelectContent>
          {regionOptions.map((r) => <SelectItem key={r} value={r}>{REGION_LABELS[r]}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

export default function BudgetPlanner() {
  const [track, setTrack] = useState<Track | null>(null);
  const [result, setResult] = useState<BudgetResult | null>(null);
  const [mode, setMode] = useState<"quick" | "wizard">("quick");
  const [wizardOpen, setWizardOpen] = useState(false);

  // Shared
  const [region, setRegion] = useState<Region>("center");
  const [finish, setFinish] = useState<FinishLevel>("standard");

  // Track 1
  const [builtSqm, setBuiltSqm] = useState(180);
  const [floors, setFloors] = useState(1);
  const [basement, setBasement] = useState(false);
  const [safeRoom, setSafeRoom] = useState(true);

  // Track 2
  const [renoSqm, setRenoSqm] = useState(100);
  const [renoType, setRenoType] = useState<RenovationType>("medium");
  const [renoFlags, setRenoFlags] = useState({ infra: false, flooring: true, kitchen: true, doors: false, windows: false });

  // Track 3
  const [room, setRoom] = useState<RoomKind>("kitchen");
  const [roomSize, setRoomSize] = useState(18);
  const [replacePlumbing, setReplacePlumbing] = useState(false);
  const [newFurniture, setNewFurniture] = useState(false);

  // Track 4
  const [svc, setSvc] = useState<ServiceKind>("interior_doors");
  const [qty, setQty] = useState(SERVICE_DEFAULT_QTY.interior_doors);
  const [svcSpecs, setSvcSpecs] = useState<ServiceSpecAnswers>({});

  const reset = () => { setTrack(null); setResult(null); setWizardOpen(false); setMode("quick"); };

  const onChangeService = (next: ServiceKind) => {
    setSvc(next);
    setQty(SERVICE_DEFAULT_QTY[next] ?? 1);
    setSvcSpecs({});
  };

  const computeBase = (): BudgetResult | null => {
    if (track === "new_build") return calcNewBuild({ builtSqm, floors, basement, safeRoom, region, finish });
    if (track === "full_renovation") return calcFullReno({ sqm: renoSqm, type: renoType, ...renoFlags, region, finish });
    if (track === "single_room") return calcSingleRoom({ room, sizeSqm: roomSize, finish, region, replacePlumbing, newFurniture });
    if (track === "single_service") return calcSingleService({ service: svc, quantity: qty, finish, region, specs: svcSpecs });
    return null;
  };

  const calculate = () => {
    if (mode === "wizard") {
      setWizardOpen(true);
      return;
    }
    const base = computeBase();
    if (base) setResult(base);
    requestAnimationFrame(() => {
      document.getElementById("budget-result")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const onWizardComplete = (answers: WizardAnswers) => {
    const base = computeBase();
    if (!base || !track) return;
    const refined = applyWizardAnswers(base, getWizardQuestions(track), answers);
    setResult(refined);
    setWizardOpen(false);
    requestAnimationFrame(() => {
      document.getElementById("budget-result")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const svcDef = SERVICES.find((s) => s.key === svc)!;

  return (
    <MobileShell>
      <div style={{ background: "var(--page-bg)", fontFamily: "'Epilogue', system-ui, sans-serif" }}>
      <BackHeader title="מחשבון תקציב מקצועי" subtitle="הערכת עלות מדויקת ב-4 מסלולים — עם יועץ AI ועסקאות מתאימות" />
      <div className="px-5 pb-28 space-y-5">

        {!track && (
          <div className="space-y-3">
            <div className="text-[13px] font-bold text-foreground" style={{ fontFamily: "'Urbanist'" }}>בחר מסלול</div>
            <div className="grid grid-cols-2 gap-3">
              {TRACKS.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.key}
                    onClick={() => { setTrack(t.key); setResult(null); }}
                    className="rounded-2xl p-4 text-right transition active:scale-[0.98] flex flex-col gap-2.5 min-h-[140px]"
                    style={{ background: t.tint, boxShadow: `0 6px 18px -10px ${t.ring}, inset 0 0 0 1px ${t.ring}` }}
                  >
                    <div className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#FFFFFF", boxShadow: `0 4px 10px -4px ${t.ring}` }}>
                      <Icon className="h-5 w-5" strokeWidth={2.2} style={{ color: t.accent }} />
                    </div>
                    <div className="font-extrabold text-[14px] text-foreground leading-tight" style={{ fontFamily: "'Urbanist'" }}>{t.label}</div>
                    <div className="text-[11px] text-muted-foreground leading-snug">{t.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {track && (() => {
          const theme = TRACKS.find((t) => t.key === track)!;
          return (
          <>
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[12px] font-extrabold" style={{ background: theme.tint, color: theme.accent, fontFamily: "'Urbanist'" }}>
                <span className="h-2 w-2 rounded-full" style={{ background: theme.accent }} />
                {theme.label}
              </div>
              <button onClick={reset} className="text-[12px] text-muted-foreground flex items-center gap-1 hover:text-foreground gb-premium-surface border border-border rounded-full px-3 py-1.5 shadow-sm">
                <RefreshCw className="h-3.5 w-3.5" /> החלף מסלול
              </button>
            </div>

            {/* Mode toggle */}
            <div className="gb-premium-surface rounded-full p-1 border border-border flex gap-1 shadow-[0_2px_10px_-4px_rgba(10,31,61,0.06)]">
              {([
                { key: "quick", label: "מהיר", desc: "טופס קצר · דיוק ±28%", icon: Zap },
                { key: "wizard", label: "אשף מדויק", desc: "5-7 שלבים · דיוק ±10%", icon: Sparkles },
              ] as const).map((m) => {
                const active = mode === m.key;
                const Icon = m.icon;
                return (
                  <button
                    key={m.key}
                    onClick={() => { setMode(m.key); setWizardOpen(false); }}
                    className="flex-1 rounded-xl px-3 py-2.5 text-right transition flex items-start gap-2"
                    style={{
                      background: active ? theme.tint : "transparent",
                      boxShadow: active ? `inset 0 0 0 1.5px ${theme.accent}` : "none",
                    }}
                  >
                    <Icon className="h-4 w-4 mt-0.5 shrink-0" style={{ color: active ? theme.accent : "#9CA3AF" }} />
                    <div>
                      <div className="text-[12.5px] font-extrabold" style={{ color: active ? theme.accent : "#6B7280", fontFamily: "'Urbanist'" }}>{m.label}</div>
                      <div className="text-[10.5px] text-[#9CA3AF] mt-0.5 leading-tight">{m.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {wizardOpen ? (
              <BudgetWizard
                questions={getWizardQuestions(track)}
                themeAccent={theme.accent}
                themeRing={theme.ring}
                themeTint={theme.tint}
                onComplete={onWizardComplete}
                onCancel={() => setWizardOpen(false)}
              />
            ) : (
            <div className="gb-premium-surface rounded-[24px] p-5 border border-border shadow-[0_4px_12px_rgba(0,0,0,0.10),0_1px_3px_rgba(0,0,0,0.06)] space-y-4">
              {(() => {
                const SwitchRow = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
                  <button
                    type="button"
                    onClick={() => onChange(!checked)}
                    className="w-full flex items-center justify-between bg-[var(--page-bg)] border border-border rounded-xl p-3.5 hover:border-[#D1D5DB] transition text-right"
                  >
                    <span className="text-[13.5px] font-bold text-foreground">{label}</span>
                    <Switch
                      checked={checked}
                      onCheckedChange={onChange}
                      className="data-[state=checked]:bg-[#0E6B5A] data-[state=unchecked]:bg-[#E5E7EB]"
                    />
                  </button>
                );

                return (
                  <>
              {track === "new_build" && (
                <>
                  <FieldGrid>
                    <div>
                      <Label className={FIELD_LABEL} style={{ fontFamily: "'Urbanist'" }}>שטח בנוי (מ"ר)</Label>
                      <Input type="number" min={40} value={builtSqm} onChange={(e) => setBuiltSqm(+e.target.value)} className={FIELD_INPUT} />
                    </div>
                    <div>
                      <Label className={FIELD_LABEL} style={{ fontFamily: "'Urbanist'" }}>מספר קומות</Label>
                      <Input type="number" min={1} max={5} value={floors} onChange={(e) => setFloors(+e.target.value)} className={FIELD_INPUT} />
                    </div>
                    <FinishSelect value={finish} onChange={setFinish} />
                    <RegionSelect value={region} onChange={setRegion} />
                  </FieldGrid>
                  <SwitchRow label="מרתף" checked={basement} onChange={setBasement} />
                  <SwitchRow label={'ממ"ד'} checked={safeRoom} onChange={setSafeRoom} />
                </>
              )}

              {track === "full_renovation" && (
                <>
                  <FieldGrid>
                    <div>
                      <Label className={FIELD_LABEL} style={{ fontFamily: "'Urbanist'" }}>גודל הבית (מ"ר)</Label>
                      <Input type="number" min={30} value={renoSqm} onChange={(e) => setRenoSqm(+e.target.value)} className={FIELD_INPUT} />
                    </div>
                    <div>
                      <Label className={FIELD_LABEL} style={{ fontFamily: "'Urbanist'" }}>סוג שיפוץ</Label>
                      <Select value={renoType} onValueChange={(v) => setRenoType(v as RenovationType)}>
                        <SelectTrigger className={FIELD_TRIGGER}><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {(Object.keys(RENO_LABELS) as RenovationType[]).map((r) => (
                            <SelectItem key={r} value={r}>{RENO_LABELS[r]}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <FinishSelect value={finish} onChange={setFinish} />
                    <RegionSelect value={region} onChange={setRegion} />
                  </FieldGrid>
                  {([
                    ["infra", "החלפת תשתיות"],
                    ["flooring", "החלפת ריצוף"],
                    ["kitchen", "מטבח חדש"],
                    ["doors", "החלפת דלתות"],
                    ["windows", "החלפת חלונות"],
                  ] as const).map(([key, label]) => (
                    <SwitchRow key={key} label={label} checked={renoFlags[key]} onChange={(v) => setRenoFlags({ ...renoFlags, [key]: v })} />
                  ))}
                </>
              )}

              {track === "single_room" && (
                <>
                  <FieldGrid>
                    <div>
                      <Label className={FIELD_LABEL} style={{ fontFamily: "'Urbanist'" }}>חדר</Label>
                      <Select value={room} onValueChange={(v) => setRoom(v as RoomKind)}>
                        <SelectTrigger className={FIELD_TRIGGER}><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {(Object.keys(ROOM_LABELS) as RoomKind[]).map((r) => (
                            <SelectItem key={r} value={r}>{ROOM_LABELS[r]}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className={FIELD_LABEL} style={{ fontFamily: "'Urbanist'" }}>גודל החדר (מ"ר)</Label>
                      <Input type="number" min={2} value={roomSize} onChange={(e) => setRoomSize(+e.target.value)} className={FIELD_INPUT} />
                    </div>
                    <FinishSelect value={finish} onChange={setFinish} />
                    <RegionSelect value={region} onChange={setRegion} />
                  </FieldGrid>
                  {["kitchen", "bathroom", "toilet"].includes(room) && (
                    <SwitchRow label="החלפת תשתיות אינסטלציה" checked={replacePlumbing} onChange={setReplacePlumbing} />
                  )}
                  {["kitchen", "living", "bedroom"].includes(room) && (
                    <SwitchRow label="ריהוט חדש" checked={newFurniture} onChange={setNewFurniture} />
                  )}
                </>
              )}

              {track === "single_service" && (
                <>
                  <FieldGrid>
                    <div className="col-span-2">
                      <Label className={FIELD_LABEL} style={{ fontFamily: "'Urbanist'" }}>בחר שירות</Label>
                      <Select value={svc} onValueChange={(v) => onChangeService(v as ServiceKind)}>
                        <SelectTrigger className={FIELD_TRIGGER}><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {SERVICES.map((s) => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className={FIELD_LABEL} style={{ fontFamily: "'Urbanist'" }}>כמות ({svcDef.unitLabel})</Label>
                      <Input
                        type="number"
                        min={1}
                        step="1"
                        value={qty}
                        onChange={(e) => setQty(+e.target.value)}
                        className={FIELD_INPUT}
                      />
                    </div>
                    <FinishSelect value={finish} onChange={setFinish} />
                    <div className="col-span-2"><RegionSelect value={region} onChange={setRegion} /></div>
                  </FieldGrid>

                  {(SERVICE_SPECS[svc] ?? []).length > 0 && (
                    <div className="space-y-3 pt-1">
                      <div className="text-[12px] font-extrabold text-[#0E6B5A]" style={{ fontFamily: "'Urbanist'" }}>
                        ✨ פרטים שיביאו את ההערכה הכי קרובה למציאות
                      </div>
                      {(SERVICE_SPECS[svc] ?? []).map((spec) => (
                        <div key={spec.id}>
                          <Label className={FIELD_LABEL} style={{ fontFamily: "'Urbanist'" }}>{spec.title}</Label>
                          <Select
                            value={svcSpecs[spec.id] ?? ""}
                            onValueChange={(v) => setSvcSpecs({ ...svcSpecs, [spec.id]: v })}
                          >
                            <SelectTrigger className={FIELD_TRIGGER}>
                              <SelectValue placeholder="בחר אפשרות" />
                            </SelectTrigger>
                            <SelectContent>
                              {spec.options.map((o) => (
                                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              <button
                onClick={calculate}
                className="w-full h-14 rounded-2xl text-white font-extrabold text-[15px] active:scale-[0.99] transition-transform"
                style={{
                  fontFamily: "'Urbanist'",
                  background: `linear-gradient(135deg, ${theme.accent} 0%, ${theme.accent}E0 100%)`,
                  boxShadow: `0 14px 28px -10px ${theme.ring}, inset 0 1px 0 rgba(255,255,255,0.25)`,
                }}
              >
                {mode === "wizard" ? "המשך לאשף השאלות" : "חשב תקציב"}
              </button>
                  </>
                );
              })()}
            </div>
            )}
          </>
          );
        })()}

        {result && (
          <div id="budget-result" className="space-y-5">
            <BudgetResultView result={result} />
            <MatchingDeals result={result} />
            <BudgetAIChat result={result} />
          </div>
        )}

        {!track && (
          <p className="text-[11px] text-[#9CA3AF] text-center pt-4">
            כל החישובים מבוססים טווחי שוק 2026 בישראל ומיועדים להתמצאות בלבד.
          </p>
        )}
      </div>
      </div>
      <BottomNav role="resident" />
    </MobileShell>
  );
}
