import { useLocale } from "@/lib/i18n/LocaleProvider";
import "@/styles/resident-refinement.css";
import "@/styles/resident-project-architectural.css";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft, Share2, Pencil, Calendar, Clock, User, Check, TrendingUp,
  ChevronLeft, Sparkles, Zap, X, Plus, Trash2, RefreshCw, ChevronDown, MapPin,
  Building2, Building, Hammer, Eye, Home, Wallet, PartyPopper, Settings, PlusSquare, ShieldCheck, Wrench, ImagePlus,
  type LucideIcon,
} from "lucide-react";
import { BottomNav } from "@/components/layout/BottomNav";
import { SupplierLogo } from "@/components/suppliers/SupplierLogo";
import { useApp } from "@/store/AppStore";
import { ErrorState, LoadingState } from "@/components/ds";
import { supabase } from "@/integrations/supabase/client";
import { cachedQuery, getCachedValue } from "@/lib/clientCache";
import { useFeatureFlag } from "@/lib/featureFlags";
import { canEditProject, useProjectData, type ProjectPatch, type ProjectRow } from "@/lib/projectData";
import { isShowcase, SHOWCASE_PROJECT_INFO, SHOWCASE_BUDGET } from "@/lib/showcase";
import { toast } from "sonner";
import { prepareProjectCover, projectCover } from "@/lib/projectStore";
import { ProjectMembersCard } from "@/components/project/ProjectMembersCard";
import { ProjectStagesStepper } from "@/components/project/ProjectStagesStepper";
import homePhoto from "@/assets/dashboard-hero-building.jpg";
import renovationPhoto from "@/assets/project-renovation.jpg";
import buildingPhoto from "@/assets/project-building.jpg";
import { CategoryIcon, StageIcon } from "@/components/ds/CategoryIcon";

const URBANIST = "'Heebo', system-ui, sans-serif";
const EPILOGUE = "'Heebo', system-ui, sans-serif";
const BRAND = "#0E6B5A";
const BRAND_DARK = "#0A5447";

export type ProjectType =
  | "new_build"
  | "renovation"
  | "extension"
  | "mamad"
  | "committee"
  | "point_service";

type ProjectInfo = {
  name: string;
  subtitle: string;
  manager: string;
  targetDate: string; // YYYY-MM-DD
  groupSavings: number;
  projectType?: ProjectType;
  coverImage?: string;
  city?: string;
  address?: string;
  // Type-specific fields (only relevant ones are used per type)
  area?: number;          // מ"ר — new_build / renovation / extension / mamad
  rooms?: number;         // חדרים
  floors?: number;        // קומות — new_build / extension
  standard?: "basic" | "standard" | "luxury"; // רמת גמר
  scope?: string[];       // renovation scope: kitchen/bath/floor/electric...
  mamadType?: "new" | "upgrade"; // ממ״ד חדש / שדרוג קיים
  units?: number;         // ועד בית — יח״ד בבניין
  committeeService?: string; // סוג שירות משותף
  serviceCategory?: string;  // שירות נקודתי
  serviceDetails?: string;
};

type ScheduleItem = { start: string; end: string };
type BudgetItem = { id: string; label: string; planned: number; actual: number; catId?: string; category?: string; date?: string; note?: string };

const DEFAULT_INFO: ProjectInfo = {
  name: "",
  subtitle: "",
  manager: "",
  targetDate: "",
  groupSavings: 0,
};

const PROJECT_TYPES: { key: ProjectType; label: string; icon: LucideIcon; desc: string }[] = [
  { key: "new_build", icon: Building2,     label: "בנייה חדשה", desc: "וילה / בית פרטי מהיסוד" },
  { key: "renovation", icon: Hammer,    label: "שיפוץ", desc: "שיפוץ דירה / בית קיים" },
  { key: "extension", icon: PlusSquare,     label: "תוספת בנייה", desc: "חדר, קומה או הרחבה" },
  { key: "mamad", icon: ShieldCheck,         label: "ממ״ד", desc: "בנייה או שדרוג ממ״ד" },
  { key: "committee", icon: Building,     label: "ועד בית / בניין משותף", desc: "רכישות ושירותים לבניין" },
  { key: "point_service", icon: Wrench, label: "שירות נקודתי", desc: "שירות/מוצר בודד" },
];

const RENOVATION_SCOPE_OPTS = [
  { id: "kitchen",  label: "מטבח" },
  { id: "bath",     label: "אמבטיה" },
  { id: "flooring", label: "ריצוף" },
  { id: "electric", label: "חשמל" },
  { id: "plumbing", label: "אינסטלציה" },
  { id: "paint",    label: "צבע" },
  { id: "windows",  label: "חלונות ודלתות" },
];

const STANDARD_OPTS: { id: NonNullable<ProjectInfo["standard"]>; label: string }[] = [
  { id: "basic", label: "בסיסי" },
  { id: "standard", label: "סטנדרטי" },
  { id: "luxury", label: "יוקרתי" },
];

const COMMITTEE_SERVICES = ["ניקיון", "גינון", "מעלית", "חשמל משותף", "צביעה", "אחר"];
const POINT_SERVICE_CATS = ["מיזוג", "דלתות", "ריצוף", "צבע", "אינסטלציה", "חשמל", "מטבח", "אחר"];

function formatDateShort(iso: string) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d}.${m}.${y.slice(2)}`;
}

type Stage = {
  key: string;
  num: number;
  title: string;
  short: string;
  catIds: string[];
  tasks: string[];
  recommendations: { title: string; subtitle: string; catId?: string }[];
};

const NEW_BUILD_STAGES: Stage[] = [
  { key: "planning", num: 1, title: "תכנון והיתרים", short: "תכנון",
    catIds: ["architect", "interior-designer", "consultant"],
    tasks: ["מדידות ראשוניות", "תכנון אדריכלי", "הגשת היתר בנייה", "אישור ועדה מקומית"],
    recommendations: [
      { title: "אדריכל מומלץ", subtitle: "תכנון פנים ומבנה" },
      { title: "יועץ קונסטרוקציה", subtitle: "ליווי מקצועי" },
      { title: "ביטוח תכנון", subtitle: "כיסוי שלב התכנון" },
    ],
  },
  { key: "structure", num: 2, title: "שלד וביסוס", short: "שלד",
    catIds: ["contractor", "skeleton"],
    tasks: ["חפירות וביסוס", "יציקת רצפה", "שלד קומה א'", "שלד קומה ב'"],
    recommendations: [
      { title: "קבלן שלד מומלץ", subtitle: "שירות מעולה ומחיר הוגן" },
      { title: "ביטוח עבודות בנייה", subtitle: "השוואת מחירים משתלמת" },
      { title: "ספק בטון", subtitle: "אספקה מהירה לאתר" },
    ],
  },
  { key: "envelope", num: 3, title: "מעטפת הבית", short: "מעטפת",
    catIds: ["cladding", "windows"],
    tasks: ["איטום גגות", "התקנת חלונות", "חיפוי חיצוני", "סיוד חוץ"],
    recommendations: [
      { title: "חברת חיפוי", subtitle: "אבן וטיח חוץ" },
      { title: "חלונות אלומיניום", subtitle: "בידוד תרמי משופר" },
      { title: "איטום מקצועי", subtitle: "אחריות ל-10 שנים" },
    ],
  },
  { key: "systems", num: 4, title: "מערכות", short: "מערכות",
    catIds: ["electric", "plumbing", "ac", "smart-home"],
    tasks: ["הכנת תשתיות חשמל", "תשתיות אינסטלציה", "התקנת צנרת מיזוג", "התקנת קופסאות ופנלים", "מערכת חכמה", "תאורה ראשונית", "בדיקות מערכת"],
    recommendations: [
      { title: "חשמלאי מוסמך", subtitle: "מערכות חכמות" },
      { title: "מצלמות אבטחה", subtitle: "התקנה מקצועית" },
      { title: "מיזוג מרכזי", subtitle: "חיסכון אנרגיה" },
    ],
  },
  { key: "finishes", num: 5, title: "גמרים", short: "גמרים",
    catIds: ["painting", "flooring", "carpentry", "kitchen", "bath"],
    tasks: ["ריצוף וחיפוי", "צביעה פנימית", "מטבח ואמבטיה", "נגרות ודלתות"],
    recommendations: [
      { title: "צבעים מומלצים", subtitle: "מתאים לשלב הבא" },
      { title: "ריצוף איכותי", subtitle: "אחריות יצרן" },
      { title: "מטבח בהתאמה", subtitle: "תכנון אישי" },
    ],
  },
  { key: "outdoor", num: 6, title: "פיתוח חוץ", short: "פיתוח",
    catIds: ["garden", "pergola"],
    tasks: ["הכשרת חצר", "גינון", "התקנת פרגולה", "תאורת חוץ"],
    recommendations: [
      { title: "גנן מומלץ", subtitle: "תכנון נוף" },
      { title: "פרגולה מעוצבת", subtitle: "התאמה אישית" },
      { title: "תאורת גינה", subtitle: "חיסכון בחשמל" },
    ],
  },
  { key: "qa", num: 7, title: "בדק ואיכלוס", short: "בדק",
    catIds: [],
    tasks: ["בדיקת קבלן", "תיקוני ליקויים", "ניקיון יסודי", "מסירה רשמית"],
    recommendations: [
      { title: "בדק בית", subtitle: "אינדקס ליקויים" },
      { title: "חברת ניקיון", subtitle: "ניקיון פוסט-בנייה" },
      { title: "ביטוח דירה", subtitle: "השוואת מחירים" },
    ],
  },
  { key: "done", num: 8, title: "סיום", short: "סיום",
    catIds: [],
    tasks: ["קבלת מפתח", "חיבור חברות תשתית", "מעבר דירה", "סיום פרויקט"],
    recommendations: [
      { title: "חברת הובלות", subtitle: "מומלצת בקבוצה" },
      { title: "מערכת סולארית", subtitle: "חיסכון לשנים" },
      { title: "אזעקה ומצלמות", subtitle: "אבטחה לבית" },
    ],
  },
];

const RENOVATION_STAGES: Stage[] = [
  { key: "reno-plan", num: 1, title: "תכנון ואפיון", short: "תכנון",
    catIds: ["interior-designer", "architect"],
    tasks: ["הגדרת היקף השיפוץ", "תכנון פנים", "הכנת כתב כמויות", "בחירת ספקים"],
    recommendations: [
      { title: "מעצב פנים", subtitle: "תכנון חכם לחלל" },
      { title: "יועץ תאורה", subtitle: "אווירה ותפקוד" },
      { title: "מנהל שיפוץ", subtitle: "ליווי צמוד" },
    ],
  },
  { key: "reno-demo", num: 2, title: "פירוקים והכנות", short: "פירוקים",
    catIds: ["contractor"],
    tasks: ["פינוי תכולה", "פירוק ריצוף וקירות", "פינוי פסולת", "הכנת השטח"],
    recommendations: [
      { title: "פינוי פסולת", subtitle: "מכולה + פינוי" },
      { title: "אחסון תכולה", subtitle: "פתרון זמני" },
      { title: "הגנה על רהיטים", subtitle: "כיסויים ויריעות" },
    ],
  },
  { key: "reno-systems", num: 3, title: "מערכות ותשתיות", short: "מערכות",
    catIds: ["electric", "plumbing", "ac"],
    tasks: ["החלפת חשמל", "החלפת אינסטלציה", "התקנת מיזוג", "בדיקות תקינות"],
    recommendations: [
      { title: "חשמלאי מוסמך", subtitle: "החלפת לוח וקווים" },
      { title: "אינסטלטור מומחה", subtitle: "צנרת חדשה" },
      { title: "מיזוג מיני-מרכזי", subtitle: "התקנה מקצועית" },
    ],
  },
  { key: "reno-kitchen-bath", num: 4, title: "מטבח ואמבטיה", short: "מטבח",
    catIds: ["kitchen", "bath"],
    tasks: ["התקנת מטבח", "חיפוי אמבטיה", "התקנת כלים סניטריים", "חיבור מים וחשמל"],
    recommendations: [
      { title: "יצרן מטבחים", subtitle: "התאמה אישית" },
      { title: "כלים סניטריים", subtitle: "מבחר איכותי" },
      { title: "אריחים ופסיפס", subtitle: "עיצוב יוקרתי" },
    ],
  },
  { key: "reno-floor-paint", num: 5, title: "ריצוף וצבע", short: "גמרים",
    catIds: ["flooring", "painting", "carpentry"],
    tasks: ["ריצוף וחיפוי", "צביעה וגבס", "התקנת דלתות פנים", "נגרות פנים"],
    recommendations: [
      { title: "צבעים איכותיים", subtitle: "גימור מושלם" },
      { title: "ריצוף פורצלן", subtitle: "עמידות ויופי" },
      { title: "נגר פנים", subtitle: "ארונות בהתאמה" },
    ],
  },
  { key: "reno-handoff", num: 6, title: "סיום ומסירה", short: "מסירה",
    catIds: [],
    tasks: ["ניקיון פוסט-שיפוץ", "בדיקת ליקויים", "תיקונים אחרונים", "החזרת תכולה"],
    recommendations: [
      { title: "ניקיון יסודי", subtitle: "פוסט-שיפוץ" },
      { title: "בדק ליקויים", subtitle: "דו״ח מקצועי" },
      { title: "הובלה פנימית", subtitle: "החזרת רהיטים" },
    ],
  },
];

const EXTENSION_STAGES: Stage[] = [
  { key: "ext-plan", num: 1, title: "תכנון והיתרים", short: "תכנון",
    catIds: ["architect", "consultant"],
    tasks: ["תכנון תוספת", "בדיקת התכנות", "הגשת היתר", "אישור שכנים"],
    recommendations: [
      { title: "אדריכל תוספות", subtitle: "התמחות בהרחבות" },
      { title: "יועץ קרקע", subtitle: "בדיקות מקדימות" },
      { title: "עורך דין מקרקעין", subtitle: "אישור שכנים" },
    ],
  },
  { key: "ext-structure", num: 2, title: "שלד וחיזוקים", short: "שלד",
    catIds: ["contractor", "skeleton"],
    tasks: ["חיזוק שלד קיים", "יציקת יסודות תוספת", "בניית שלד חדש", "חיבור למבנה"],
    recommendations: [
      { title: "קבלן שלד מנוסה", subtitle: "עבודות תוספת" },
      { title: "חיזוק קונסטרוקטיבי", subtitle: "עבודות ברזל" },
      { title: "ביטוח עבודות", subtitle: "כיסוי מלא" },
    ],
  },
  { key: "ext-envelope", num: 3, title: "מעטפת ואיטום", short: "מעטפת",
    catIds: ["cladding", "windows"],
    tasks: ["איטום גג ותפרים", "התקנת חלונות", "חיפוי חיצוני", "התאמה לחזית"],
    recommendations: [
      { title: "איטום מקצועי", subtitle: "תפרי חיבור" },
      { title: "חלונות מבודדים", subtitle: "בידוד תרמי" },
      { title: "חיפוי תואם", subtitle: "התאמה למבנה קיים" },
    ],
  },
  { key: "ext-systems", num: 4, title: "מערכות וגמרים", short: "גמרים",
    catIds: ["electric", "plumbing", "flooring", "painting"],
    tasks: ["הרחבת חשמל", "הרחבת אינסטלציה", "ריצוף וצבע", "התאמה לחלל הקיים"],
    recommendations: [
      { title: "חשמלאי", subtitle: "הרחבת לוח" },
      { title: "ריצוף מותאם", subtitle: "המשכיות עיצובית" },
      { title: "צבע וגמרים", subtitle: "התאמה למבנה" },
    ],
  },
  { key: "ext-handoff", num: 5, title: "מסירה ואיכלוס", short: "מסירה",
    catIds: [],
    tasks: ["בדיקת ליקויים", "ניקיון סופי", "קבלת טופס 4", "איכלוס"],
    recommendations: [
      { title: "בדק בית", subtitle: "אינדקס ליקויים" },
      { title: "ניקיון פוסט-בנייה", subtitle: "מקצועי" },
      { title: "ריהוט תוספת", subtitle: "התאמה אישית" },
    ],
  },
];

const MAMAD_STAGES: Stage[] = [
  { key: "mamad-plan", num: 1, title: "תכנון ואישורים", short: "תכנון",
    catIds: ["architect", "consultant"],
    tasks: ["תכנון לפי תקן פיקוד העורף", "הגשת בקשה להיתר", "אישור מהנדס", "אישור פיקוד העורף"],
    recommendations: [
      { title: "מהנדס מומחה ממ״ד", subtitle: "תקני פיקוד העורף" },
      { title: "אדריכל ממ״ד", subtitle: "שילוב בדירה" },
      { title: "יועץ בטיחות", subtitle: "אישורים ותקנים" },
    ],
  },
  { key: "mamad-structure", num: 2, title: "בנייה ויציקה", short: "יציקה",
    catIds: ["contractor", "skeleton"],
    tasks: ["חפירה וביסוס", "יציקת רצפה מזוינת", "יציקת קירות בטון", "יציקת תקרה"],
    recommendations: [
      { title: "קבלן ממ״ד מוסמך", subtitle: "ניסיון מוכח" },
      { title: "ברזל בנייה", subtitle: "אספקה לאתר" },
      { title: "בטון מזוין", subtitle: "משאבות בטון" },
    ],
  },
  { key: "mamad-door", num: 3, title: "דלת וחלון ממ״ד", short: "דלת",
    catIds: ["windows"],
    tasks: ["התקנת דלת ממ״ד תקנית", "התקנת חלון אטום", "מערכת סינון אוויר", "בדיקת אטימות"],
    recommendations: [
      { title: "יבואן דלתות ממ״ד", subtitle: "תקן ישראלי" },
      { title: "חלון ממ״ד", subtitle: "אטום ומזוין" },
      { title: "מערכת סינון", subtitle: "NBC filter" },
    ],
  },
  { key: "mamad-finish", num: 4, title: "גמרים ואישור", short: "אישור",
    catIds: ["electric", "painting", "flooring"],
    tasks: ["חשמל ותאורה", "ריצוף וצבע", "בדיקת פיקוד העורף", "קבלת אישור סופי"],
    recommendations: [
      { title: "חשמלאי מוסמך", subtitle: "תקן ממ״ד" },
      { title: "ריצוף וצבע", subtitle: "גימור פנים" },
      { title: "בדיקת קבלה", subtitle: "אישור רשמי" },
    ],
  },
];

const COMMITTEE_STAGES: Stage[] = [
  { key: "com-needs", num: 1, title: "אפיון צרכים", short: "אפיון",
    catIds: [],
    tasks: ["איסוף פניות דיירים", "קביעת סדרי עדיפויות", "אישור אסיפת דיירים", "הגדרת תקציב"],
    recommendations: [
      { title: "יועץ ועד בית", subtitle: "ליווי מקצועי" },
      { title: "עורך דין ועדים", subtitle: "החלטות חוקיות" },
      { title: "מערכת ניהול", subtitle: "דיגיטלית לוועד" },
    ],
  },
  { key: "com-quotes", num: 2, title: "בקשת הצעות", short: "הצעות",
    catIds: [],
    tasks: ["פנייה לספקים", "השוואת הצעות", "בדיקת המלצות", "הצגה לדיירים"],
    recommendations: [
      { title: "השוואת מחירים", subtitle: "רכישה קבוצתית" },
      { title: "בדיקת ספקים", subtitle: "ביקורות ואמינות" },
      { title: "מכרז דיגיטלי", subtitle: "פלטפורמה שקופה" },
    ],
  },
  { key: "com-select", num: 3, title: "בחירת ספק וחוזה", short: "חוזה",
    catIds: [],
    tasks: ["הצבעת דיירים", "משא ומתן על תנאים", "חתימה על הסכם", "גיבוש לוח זמנים"],
    recommendations: [
      { title: "הסכם משפטי", subtitle: "בדיקת עו״ד" },
      { title: "ביטוח עבודות", subtitle: "כיסוי לרכוש המשותף" },
      { title: "גובה תשלומים", subtitle: "מערכת גבייה" },
    ],
  },
  { key: "com-exec", num: 4, title: "ביצוע ופיקוח", short: "ביצוע",
    catIds: [],
    tasks: ["התחלת עבודות", "פיקוח שוטף", "עדכון דיירים", "אישור אבני דרך"],
    recommendations: [
      { title: "מפקח בנייה", subtitle: "פיקוח שוטף" },
      { title: "עדכוני דיירים", subtitle: "וואטסאפ ועד" },
      { title: "תיעוד עבודות", subtitle: "תמונות ודוחות" },
    ],
  },
  { key: "com-handoff", num: 5, title: "מסירה וסיכום", short: "סיכום",
    catIds: [],
    tasks: ["בדיקת עבודות", "אישור סיום", "תשלום סופי", "הפצת דו״ח לדיירים"],
    recommendations: [
      { title: "בדק סופי", subtitle: "בדיקת ליקויים" },
      { title: "אחריות ספק", subtitle: "מסמך אחריות" },
      { title: "דו״ח סיכום", subtitle: "שקיפות מלאה" },
    ],
  },
];

const POINT_SERVICE_STAGES: Stage[] = [
  { key: "ps-request", num: 1, title: "הגדרת השירות", short: "הגדרה",
    catIds: [],
    tasks: ["פירוט הצורך", "בחירת קטגוריה", "הגדרת לוח זמנים", "קביעת תקציב"],
    recommendations: [
      { title: "יועץ מקצועי", subtitle: "התאמת השירות" },
      { title: "בדיקת דחיפות", subtitle: "שירותי חירום" },
      { title: "מחירון שוק", subtitle: "טווח מחירים" },
    ],
  },
  { key: "ps-quotes", num: 2, title: "הצעות מחיר", short: "הצעות",
    catIds: [],
    tasks: ["פנייה ל-3 ספקים", "השוואת הצעות", "בדיקת ביקורות", "בחירת ספק"],
    recommendations: [
      { title: "השוואת ספקים", subtitle: "מחיר וזמינות" },
      { title: "ביקורות אמת", subtitle: "לקוחות אחרונים" },
      { title: "אחריות בכתב", subtitle: "הגנה משפטית" },
    ],
  },
  { key: "ps-exec", num: 3, title: "ביצוע השירות", short: "ביצוע",
    catIds: [],
    tasks: ["תיאום מועד", "ביצוע העבודה", "בדיקה בזמן אמת", "אישור השלמה"],
    recommendations: [
      { title: "תיעוד לפני/אחרי", subtitle: "תמונות ובידקה" },
      { title: "בדיקת איכות", subtitle: "לפני התשלום" },
      { title: "אחריות שירות", subtitle: "מסמך רשמי" },
    ],
  },
  { key: "ps-done", num: 4, title: "תשלום וסיום", short: "סיום",
    catIds: [],
    tasks: ["קבלת חשבונית", "ביצוע תשלום", "כתיבת ביקורת", "שמירת מסמכים"],
    recommendations: [
      { title: "תשלום מאובטח", subtitle: "אמצעי דיגיטלי" },
      { title: "ביקורת ללקוחות", subtitle: "עזרה לקהילה" },
      { title: "ארכיון דיגיטלי", subtitle: "שמירת חשבוניות" },
    ],
  },
];

const STAGES_BY_TYPE: Record<ProjectType, Stage[]> = {
  new_build: NEW_BUILD_STAGES,
  renovation: RENOVATION_STAGES,
  extension: EXTENSION_STAGES,
  mamad: MAMAD_STAGES,
  committee: COMMITTEE_STAGES,
  point_service: POINT_SERVICE_STAGES,
};

const CATEGORY_ID_ALIASES: Record<string, string> = {
  architect: "sc-arch",
  "interior-designer": "sc-interior",
  consultant: "sc-consultants",
  "construction-supervisor": "sc-supervision",
  contractor: "sc-contractors",
  "turnkey-contractor": "s-cont-turnkey",
  skeleton: "sc-skeleton",
  cladding: "sc-cladding",
  windows: "sc-windows",
  doors: "sc-doors",
  "security-door": "s-door-security",
  electric: "sc-elec",
  lighting: "sc-lighting",
  plumbing: "sc-plumb",
  ac: "sc-climate",
  "smart-home": "sc-smart",
  painting: "sc-paint",
  flooring: "sc-floor",
  gypsum: "sc-gypsum",
  carpentry: "sc-carpentry",
  closets: "sc-closets",
  kitchen: "sc-kitchen",
  bath: "sc-bath",
  sanitary: "s-bath-sanitary",
  showers: "s-bath-showers",
  garden: "sc-garden",
  pergola: "s-hard-pergola",
  cleaning: "sc-cleaning",
  intercom: "sc-security",
  elevators: "s-mnt-elevator",
  c_1778448823740: "sc-solar",
};

const normalizeStageCategoryIds = (stage: Stage): Stage => ({
  ...stage,
  catIds: Array.from(new Set(stage.catIds.map((id) => CATEGORY_ID_ALIASES[id] ?? id))),
});

export const getStagesFor = (t: ProjectType | undefined): Stage[] =>
  (STAGES_BY_TYPE[t ?? "new_build"] ?? NEW_BUILD_STAGES).map(normalizeStageCategoryIds);

// Default budget items derived from stage categories (used for auto-sync)
const BUDGET_TEMPLATE: Array<{ label: string; planned: number; catId: string }> = [
  { label: "תכנון אדריכלי וייעוץ", planned: 35000, catId: "sc-arch" },
  { label: "קבלן שלד וביסוס", planned: 180000, catId: "sc-contractors" },
  { label: "חלונות וחיפוי חוץ", planned: 60000, catId: "sc-windows" },
  { label: "חשמל ותאורה", planned: 45000, catId: "sc-elec" },
  { label: "אינסטלציה", planned: 32000, catId: "sc-plumb" },
  { label: "מיזוג אוויר", planned: 28000, catId: "sc-climate" },
  { label: "ריצוף וחיפוי", planned: 55000, catId: "sc-floor" },
  { label: "מטבח", planned: 75000, catId: "sc-kitchen" },
  { label: "צבע ונגרות", planned: 38000, catId: "sc-paint" },
  { label: "פיתוח חוץ וגינון", planned: 42000, catId: "sc-garden" },
];

interface SupplierLite {
  id: string; business_name: string; short_description: string | null;
  logo_url: string | null; categories: string[];
}

type SupplierCategoryRow = { supplier_id: string; category_id: string };

const uid = () => Math.random().toString(36).slice(2, 9);

export default function ProjectManagement() {
  const { user } = useApp();
  return <ProjectManagementWorkspace key={user?.id ?? "signed-out"} />;
}
function ProjectManagementWorkspace() {
  const { t: tr, dir } = useLocale();
  const location = useLocation();
  const navigate = useNavigate();
  const { categories, user } = useApp();
  const demo = isShowcase();
  const project = useProjectData(demo ? undefined : user?.id, true);
  const [demoRow, setDemoRow] = useState<ProjectRow>(() => ({
    project_id: "demo", updated_at: "demo", updated_by: null,
    info: SHOWCASE_PROJECT_INFO, budget: SHOWCASE_BUDGET, budget_total: 320000,
    schedule: {}, tasks: {}, progress: {}, current_idx: -1,
  }));
  const row = demo ? demoRow : project.row;
  const activeProjectId = demo ? null : row?.project_id ?? null;
  const isViewer = !demo && !canEditProject(project.role);
  const projectLoading = !demo && (!user?.id || project.isPending);
  const projectError = demo ? null : project.isError ? project.error : !projectLoading && !row ? new Error("project_data_missing") : null;
  const retryProjectLoad = () => { void project.refetch(); };
  const info = { ...DEFAULT_INFO, ...(row?.info && typeof row.info === "object" && !Array.isArray(row.info) ? row.info : {}) } as ProjectInfo;
  const stages = useMemo(() => getStagesFor(info.projectType), [info.projectType]);
  const completed = (row?.tasks && typeof row.tasks === "object" && !Array.isArray(row.tasks) ? row.tasks : {}) as Record<string, boolean>;
  const calculateAutoIdx = (list: Stage[], tasks: Record<string, boolean>) => {
    const idx = list.findIndex(s => s.tasks.length > 0 && s.tasks.some(t => !tasks[`${s.key}::${t}`]));
    return idx < 0 ? list.length - 1 : idx;
  };
  const autoIdx = calculateAutoIdx(stages, completed);
  const [viewerStage, setViewerStage] = useState<number | null>(null);
  const savedProgress = row?.progress && typeof row.progress === "object" && !Array.isArray(row.progress) ? row.progress : {};
  const storedManual = savedProgress.manualStageIdx;
  const manualIdx = typeof storedManual === "number" && Number.isInteger(storedManual) && storedManual >= 0 && storedManual < stages.length
    ? storedManual : row && row.current_idx > 0 && row.current_idx < stages.length ? row.current_idx : null;
  const currentIdx = Math.min(Math.max(0, (isViewer ? viewerStage : null) ?? manualIdx ?? autoIdx), stages.length - 1);
  const current = stages[currentIdx];
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const modalVersion = useRef<string | undefined>(undefined);
  const save = async (patch: ProjectPatch, version?: string) => {
    if (isViewer || busy.current || !row) return false;
    if (demo) { setDemoRow(prev => ({ ...prev, ...patch })); return true; }
    busy.current = true;
    setSaving(true);
    try { await project.save(patch, version); return true; }
    catch {
      toast.error("השינוי לא נשמר. ייתכן שהפרויקט עודכן ממכשיר אחר או שהחיבור נקטע. בדקו את הנתונים ונסו שוב.");
      return false;
    } finally { busy.current = false; setSaving(false); }
  };
  const progressFor = (list: Stage[], tasks: Record<string, boolean>, index: number, manual: number | null = null) => ({
    tasksDone: list.reduce((n, s) => n + s.tasks.filter(t => tasks[`${s.key}::${t}`]).length, 0),
    tasksTotal: list.reduce((n, s) => n + s.tasks.length, 0),
    stageIdx: index, manualStageIdx: manual, stagesCount: list.length, currentStageTitle: list[index]?.title ?? "", updatedAt: Date.now(),
  });
  const toggleTask = (key: string) => {
    const next = { ...completed, [key]: !completed[key] };
    const index = manualIdx ?? calculateAutoIdx(stages, next);
    void save({ tasks: next, progress: progressFor(stages, next, index, manualIdx) });
  };
  const setStage = (i: number) => {
    if (isViewer) { setViewerStage(i); return; }
    // Keep the old current_idx sentinel; explicit stage zero is recorded in progress.
    const manual = i === autoIdx ? null : i;
    void save({ current_idx: manual ?? 0, progress: progressFor(stages, completed, i, manual) });
  };

  // Suppliers
  const cached = getCachedValue<SupplierLite[]>("categories:suppliers:v2", 5 * 60_000);
  const [suppliers, setSuppliers] = useState<SupplierLite[]>(() => cached ?? []);
  const [suppliersError, setSuppliersError] = useState(false);
  const [suppliersTick, setSuppliersTick] = useState(0);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setSuppliersError(false);
      try {
      const data = await cachedQuery<SupplierLite[]>("categories:suppliers:v2", async () => {
        const { data } = await supabase
          .from("suppliers")
          .select("id,business_name,short_description,logo_url,categories")
          .eq("is_active", true).eq("is_deleted", false)
          .in("approval_status", ["approved", "active"])
          .order("business_name");
        const supplierRows = ((data ?? []) as SupplierLite[]).map((s) => ({ ...s, categories: s.categories ?? [] }));
        const supplierIds = supplierRows.map((s) => s.id);
        const { data: joins } = supplierIds.length
          ? await supabase.from("supplier_categories").select("supplier_id,category_id").in("supplier_id", supplierIds)
          : { data: [] };
        const bySupplier: Record<string, string[]> = {};
        ((joins ?? []) as SupplierCategoryRow[]).forEach((row) => {
          (bySupplier[row.supplier_id] ||= []).push(row.category_id);
        });
        return supplierRows.map((s) => ({
          ...s,
          categories: bySupplier[s.id]?.length ? bySupplier[s.id] : s.categories.map((id) => CATEGORY_ID_ALIASES[id] ?? id),
        }));
      }, 5 * 60_000);
      if (!cancelled) setSuppliers(data);
      } catch {
        if (!cancelled) setSuppliersError(true);
      }
    })();
    return () => { cancelled = true; };
  }, [suppliersTick]);

  const stageSuppliers = useMemo(() => {
    if (!current.catIds.length) return [];
    return suppliers
      .filter((s) => (s.categories ?? []).some((c) => current.catIds.includes(c)))
      .slice(0, 4);
  }, [suppliers, current]);

  const stageTaskKeys = current.tasks.map((t) => `${current.key}::${t}`);
  const doneTasks = stageTaskKeys.filter((k) => completed[k]).length;

  // Overall progress
  const overallDone = stages.reduce(
    (sum, s) => sum + s.tasks.filter((t) => completed[`${s.key}::${t}`]).length, 0
  );
  const overallTotal = stages.reduce((sum, s) => sum + s.tasks.length, 0);
  const overallPct = overallTotal > 0 ? Math.round((overallDone / overallTotal) * 100) : 0;
  const stagesDone = stages.filter((s) =>
    s.tasks.length > 0 && s.tasks.every((t) => completed[`${s.key}::${t}`])
  ).length;

  const schedule = (row?.schedule && typeof row.schedule === "object" && !Array.isArray(row.schedule) ? row.schedule : {}) as Record<string, ScheduleItem>;
  const budget = (Array.isArray(row?.budget) ? row.budget : []) as BudgetItem[];
  const budgetTotal = Number(row?.budget_total || budget.reduce((total, item) => total + (item.planned || 0), 0));
  const budgetUsed = budget.reduce((s, b) => s + (b.actual || 0), 0);
  const groupSavings = info.groupSavings;
  const overPct = budgetUsed > budgetTotal && budgetTotal > 0
    ? Math.round(((budgetUsed - budgetTotal) / budgetTotal) * 100) : 0;
  const budgetUsage = budgetTotal > 0 ? Math.round(budgetUsed / budgetTotal * 100) : 0;
  const defaultPhoto = info.projectType === "renovation" ? renovationPhoto : info.projectType === "committee" ? buildingPhoto : info.projectType === "mamad" ? "/assets/catalog-realistic/foundation.webp" : homePhoto;
  const projectPhoto = projectCover(info.coverImage) ?? defaultPhoto;

  const [editInfoOpen, setEditInfoOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [pendingBudget] = useState(() => location.state?.openBudget === true);
  const openedBudget = useRef(false);
  useEffect(() => {
    if (pendingBudget && row && !openedBudget.current) {
      openedBudget.current = true;
      modalVersion.current = row.updated_at;
      setBudgetOpen(true);
    }
  }, [pendingBudget, row, isViewer]);
  const openEditor = (setter: (v: boolean) => void) => {
    if (isViewer || saving || !row) return;
    modalVersion.current = row.updated_at;
    setter(true);
  };

  // Feature flag — AI cost estimate is admin-controlled and hidden by default.
  const aiEstimateEnabled = useFeatureFlag("aiCostEstimate");

  if (projectLoading || projectError) {
    return (
      <div
        dir={dir}
        className="gb-resident-project min-h-screen min-h-[100dvh] w-full"
        style={{ background: "#f8f7f2", fontFamily: EPILOGUE, color: "#2D2D2D" }}
      >
        <div
          className="mx-auto w-full max-w-[var(--app-max-w)] px-4 lg:px-6 pt-[calc(env(safe-area-inset-top)+12px)] flex items-center justify-center"
          style={{ minHeight: "60dvh", paddingBottom: "calc(env(safe-area-inset-bottom) + var(--dock-height) + 24px)" }}
        >
          {projectError ? (
            <ErrorState
              title={tr("לא הצלחנו לטעון את הפרויקט")}
              description={tr("ייתכן שהחיבור לרשת נקטע. אפשר לנסות שוב.")}
              onRetry={retryProjectLoad}
            />
          ) : (
            <LoadingState label={tr("טוען את הפרויקט...")} />
          )}
        </div>
        <BottomNav role="resident" />
      </div>
    );
  }

  return (
    <div
      dir={dir}
      className="gb-resident-project min-h-screen min-h-[100dvh] w-full"
      style={{ background: "#f8f7f2", fontFamily: EPILOGUE, color: "#2D2D2D" }}
    >
      <div
        className="mx-auto w-full max-w-[var(--app-max-w)] px-4 lg:px-6 pt-[calc(env(safe-area-inset-top)+12px)]"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + var(--dock-height) + 24px)" }}
      >
        <header className="gb-pm-header flex items-center gap-3 mb-3">
          <button onClick={() => navigate(-1)} className="w-11 h-11 rounded-full border border-[#dedbd1] bg-white flex items-center justify-center text-[#19503e] shrink-0" aria-label={tr("חזרה")}>
            <ChevronLeft className={`h-5 w-5 ${dir === "rtl" ? "rotate-180" : ""}`} />
          </button>
          <h1 className="text-[21px] font-semibold text-[#153e30]">{tr("ניהול הפרויקט")}</h1>
        </header>

        {saving && <div role="status" className="mb-2 text-sm text-muted-foreground">{tr("שומר שינויים...")}</div>}
        {isViewer && (
          <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] font-semibold text-amber-900 flex items-center gap-2">
            <Eye className="h-4.5 w-4.5" strokeWidth={1.9} aria-hidden />
            <span>{tr("מצב צפייה בלבד — כחבר Viewer בפרויקט תוכל לראות אך לא לערוך.")}</span>
          </div>
        )}


        <div className="gb-pm-overview">
        {/* Project card / empty state */}
        {!info.name && !info.manager && !info.targetDate ? (
          <div className="gb-premium-surface rounded-3xl p-6 border border-border shadow-[0_8px_24px_-12px_rgba(14,107,90,0.18)] text-center">
            <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-[36px]" style={{ background: "linear-gradient(135deg,#0E6B5A 0%,#3aa089 100%)" }}>
              <Home className="h-6 w-6" strokeWidth={1.75} aria-hidden />
            </div>
            <h2 className="text-[16px] font-extrabold text-foreground mt-4" style={{ fontFamily: URBANIST }}>{tr("פרטי הפרויקט")}
            </h2>
            <p className="text-[13px] text-muted-foreground mt-1 leading-relaxed">{tr("הזינו את שם הפרויקט, שם מנהל הפרויקט ותאריך צפי סיום כדי לנהל את הבנייה בצורה מסודרת")}
            </p>
            <button
              disabled={isViewer || saving} onClick={() => openEditor(setEditInfoOpen)}
              className="mt-5 w-full py-3 rounded-2xl text-white text-[14px] font-bold active:scale-[0.98] transition-transform"
              style={{ background: BRAND, fontFamily: URBANIST }}
            >{tr("מילוי פרטי פרויקט")}
            </button>
          </div>
        ) : (
          <section className="gb-project-panel gb-pm-summary p-4">
            <div className="gb-pm-summary-main">
              <div className="gb-pm-summary-copy min-w-0">
                <h2 className="text-[18px] font-semibold text-[#153e30] break-words">{info.name || tr("שם הפרויקט")}</h2>
                {info.subtitle && <p className="text-[13px] text-[#59685e] break-words">{info.subtitle}</p>}
                <div className="gb-pm-stage-tag">{tr("שלב {current} מתוך {total}").replace("{current}", String(autoIdx + 1)).replace("{total}", String(stages.length))}</div>
                <div className="font-semibold text-[15px] text-[#19503e]">{tr(stages[autoIdx]?.title || current.title)}</div>
                {!isViewer && <button type="button" disabled={saving} onClick={() => openEditor(setEditInfoOpen)} className="gb-project-edit" aria-label={tr("עריכת פרטי פרויקט")}><Pencil size={15} aria-hidden/>{tr("עריכת פרטים")}</button>}
              </div>
              <div className="gb-pm-photo">
                <img src={projectPhoto} alt="" width={480} height={480} decoding="async"/>
              </div>
            </div>
            <div className="gb-pm-progress-label flex justify-between items-center mt-3 text-[12px] text-[#59685e]">
              <span>{tr("התקדמות הפרויקט · {done} מתוך {total} משימות").replace("{done}", String(overallDone)).replace("{total}", String(overallTotal))}</span><strong dir="ltr" className="font-semibold text-[#19503e]">{overallPct}%</strong>
            </div>
            <div className="h-1.5 mt-1 rounded-full bg-[#e3e6dc] overflow-hidden" role="progressbar" aria-label={tr("התקדמות הפרויקט")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={overallPct}>
              <div className="h-full bg-[#19503e] rounded-full" style={{width: `${overallPct}%`}}/>
            </div>
            <div className="gb-pm-meta grid grid-cols-2 gap-3 mt-3 pt-2 border-t border-[#e6e2d8]">
              <div className="min-w-0"><div className="text-[11px] text-[#59685e]">{tr("מנהל הפרויקט")}</div><p className="font-semibold text-[13px] break-words">{info.manager || tr("לא הוגדר")}</p></div>
              <div><div className="text-[11px] text-[#59685e]">{tr("תאריך יעד")}</div><p className="font-semibold text-[13px]">{info.targetDate ? formatDateShort(info.targetDate) : tr("לא הוגדר")}</p></div>
            </div>
          </section>
        )}

        <div className="gb-pm-actions">
        {/* Budget management — persistent primary action */}
        <button type="button"
          disabled={saving} onClick={() => { if (row) { modalVersion.current = row.updated_at; setBudgetOpen(true); } }}
          className="gb-pm-budget w-full text-start"
        >
          <div className="gb-pm-budget-head">
            <Wallet size={19} aria-hidden="true"/>
            <h3>{tr("ניהול תקציב")}</h3>
            <span className="gb-pm-budget-status">{budgetTotal <= 0 ? tr("לא הוגדר") : overPct === 0 ? tr("בתקציב") : tr("{percent}% חריגה").replace("{percent}", String(overPct))}</span>
            <ChevronLeft size={18} className="ltr:rotate-180" aria-hidden="true"/>
          </div>
          <div className="gb-pm-budget-main">
            <div className="min-w-0">
              <p>{budgetTotal <= 0 ? tr("תקציב כולל") : budgetUsed > budgetTotal ? tr("חריגה מהתקציב") : tr("יתרה בתקציב")}</p>
              <strong dir="ltr">₪{(budgetTotal > 0 ? Math.abs(budgetTotal - budgetUsed) : budgetTotal).toLocaleString("he-IL")}</strong>
            </div>
            <div className="gb-pm-budget-usage">
              <strong dir="ltr">{budgetTotal > 0 ? `${budgetUsage}%` : "—"}</strong>
              <span>{tr("ניצול תקציב")}</span>
            </div>
          </div>
          <div className="gb-pm-budget-track" aria-hidden="true"><span style={{width: `${Math.max(0, Math.min(100, budgetUsage))}%`}}/></div>
          <div className="gb-pm-budget-foot">
            <span>{tr("הוצאות")} <bdi dir="ltr">₪{budgetUsed.toLocaleString("he-IL")}</bdi></span>
            <span>{tr("מתוך")} <bdi dir="ltr">₪{budgetTotal.toLocaleString("he-IL")}</bdi></span>
          </div>
          {groupSavings > 0 && <span className="gb-pm-budget-saving">{tr("חיסכון קבוצתי")} <bdi dir="ltr">₪{groupSavings.toLocaleString("he-IL")}</bdi></span>}
        </button>

        {!demo && <ProjectMembersCard
          projectId={activeProjectId}
          projectLoading={projectLoading}
          projectError={projectError}
          onRetryProject={retryProjectLoad}
        />}
        </div>
        </div>

        {/* AI Cost Estimation — hidden by default, admin-controlled feature flag */}
        {aiEstimateEnabled && (
          <button
            onClick={() =>
              navigate("/resident/budget-planner", {
                state: {
                  fromProject: true,
                  projectType: info.projectType,
                  area: info.area,
                  rooms: info.rooms,
                  floors: info.floors,
                  standard: info.standard,
                  scope: info.scope,
                  mamadType: info.mamadType,
                  units: info.units,
                  committeeService: info.committeeService,
                  serviceCategory: info.serviceCategory,
                  serviceDetails: info.serviceDetails,
                  projectName: info.name,
                },
              })
            }
            className="mt-3 w-full gb-premium-surface rounded-3xl p-4 border border-border shadow-[0_8px_24px_-12px_rgba(14,107,90,0.18)] text-start active:scale-[0.99] transition-transform flex items-center gap-3"
          >
            <div
              className="w-14 h-14 rounded-2xl shrink-0 flex items-center justify-center text-[28px]"
              style={{ background: "linear-gradient(135deg,#EEF4FF 0%,#F5F3FF 100%)" }}
              aria-hidden
            >
              <Sparkles className="h-5 w-5" strokeWidth={1.8} aria-hidden />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="text-[14.5px] font-extrabold text-foreground" style={{ fontFamily: URBANIST }}>{tr("אומדן עלות AI")}
                </h3>
                <span className="text-[9.5px] font-bold text-[#0E6B5A] bg-[#0E6B5A]/10 px-1.5 py-0.5 rounded-full">
                  {info.projectType ? tr("מותאם אישית") : tr("שלב תכנון")}
                </span>
              </div>
              <p className="text-[11.5px] text-muted-foreground mt-1 leading-snug">
                {info.projectType
                  ? tr("אומדן חכם לפי סוג הפרויקט והנתונים שהזנת בפרטי הפרויקט.")
                  : tr("מלא/י תחילה את פרטי הפרויקט לקבלת אומדן מדויק ואישי.")}
              </p>
            </div>
            <ChevronLeft className="h-4 w-4 text-gray-400 shrink-0" />
          </button>
        )}

        <div className="gb-pm-stages-heading mt-5 mb-2 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-[17px] font-semibold text-[#153e30]">{tr("שלבי הפרויקט")}</h3>
            <p className="text-[12px] text-[#59685e]">{tr("{done} מתוך {total} הושלמו").replace("{done}", String(stagesDone)).replace("{total}", String(stages.length))}</p>
          </div>
          <button disabled={isViewer || saving} onClick={() => openEditor(setScheduleOpen)} className="inline-flex items-center gap-1.5 min-h-11 px-3 rounded-xl border border-[#dedbd1] bg-white text-[12px] font-semibold text-[#19503e] whitespace-nowrap">
            <Calendar size={16} />{tr("לוח זמנים")}
          </button>
        </div>
        <ProjectStagesStepper stages={stages} currentIdx={currentIdx} doneBeforeIdx={autoIdx} completedKeys={stages.filter(stage => stage.tasks.length > 0 && stage.tasks.every(task => completed[`${stage.key}::${task}`])).map(stage => stage.key)} onSelect={setStage} className="gb-pm-stepper" />

        {/* Current stage section */}
        <div className="mt-3 gb-project-panel gb-pm-stage-detail p-3.5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#F0F9F6" }}>
                <StageIcon stageKey={current.key} size={20} />
              </span>
              <div>
                <div className="text-[15px] font-extrabold text-foreground leading-tight" style={{ fontFamily: URBANIST }}>
                  {currentIdx === autoIdx ? tr("השלב הנוכחי: ") : ""}{tr(current.title)}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {tr("{done} מתוך {total} משימות הושלמו").replace("{done}", String(doneTasks)).replace("{total}", String(current.tasks.length))}
                </div>
              </div>
            </div>
          </div>

          <div className="gb-pm-task-progress" role="progressbar" aria-label={tr("התקדמות משימות בשלב")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={current.tasks.length ? Math.round(doneTasks / current.tasks.length * 100) : 0}>
            <span style={{width: `${current.tasks.length ? doneTasks / current.tasks.length * 100 : 0}%`}}/>
          </div>
          {/* Tasks */}
          <div className="gb-pm-task-list rounded-xl border border-[#edeae2] p-2.5 mb-3">
            <div className="text-[12px] font-extrabold text-gray-700 mb-2" style={{ fontFamily: URBANIST }}>{tr("משימות בשלב זה")}
            </div>
            <ul className="space-y-1.5">
              {current.tasks.map((t) => {
                const key = `${current.key}::${t}`;
                const done = !!completed[key];
                return (
                  <li key={t}>
                    <button
                      disabled={isViewer || saving} onClick={() => toggleTask(key)}
                      aria-pressed={done} className="gb-pm-task w-full min-h-11 flex flex-row-reverse items-center justify-end gap-3 py-2 px-2 rounded-lg text-start hover:bg-[#f2f5ef]"
                    >
                      <span className={`text-[13px] font-medium ${done ? "text-gray-400 line-through" : "text-gray-800"}`}>
                        {tr(t)}
                      </span>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all ${
                          done ? "text-white" : "border-2 border-gray-300 bg-white"
                        }`}
                        style={done ? { background: BRAND } : undefined}
                      >
                        {done && <Check className="h-3 w-3" strokeWidth={3.5} />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Suppliers in this stage */}
          {suppliersError && suppliers.length === 0 && (
            <div className="rounded-2xl gb-premium-surface border border-[#EDEAE3] p-4 text-center">
              <p className="text-[13px] font-semibold text-foreground">{tr("לא הצלחנו לטעון ספקים לשלב זה")}</p>
              <button
                onClick={() => setSuppliersTick((t) => t + 1)}
                className="mt-3 h-10 px-5 rounded-xl bg-[#0E6B5A] text-white text-[13px] font-bold active:scale-95 transition"
              >{tr("נסו שוב")}
              </button>
            </div>
          )}
          {stageSuppliers.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="text-[12px] font-extrabold text-gray-700" style={{ fontFamily: URBANIST }}>{tr("ספקים בשלב זה")}
                </div>
                <button
                  onClick={() => navigate(`/resident/categories/${current.catIds[0]}`)}
                  className="text-[11px] font-bold text-[#0E6B5A] flex items-center gap-0.5 active:scale-95"
                >{tr("לכל הספקים")} <ChevronLeft className="h-3 w-3" />
                </button>
              </div>
              <div className="space-y-2">
                {stageSuppliers.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => navigate(`/suppliers/${s.id}`)}
                    className="w-full flex items-center gap-3 p-2.5 bg-[#FAFAF7] rounded-xl text-start active:scale-[0.99] transition-transform"
                  >
                    <SupplierLogo name={s.business_name} logoUrl={s.logo_url} size="sm" />
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-bold text-foreground truncate" style={{ fontFamily: URBANIST }}>
                        {s.business_name}
                      </div>
                      <div className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
                        <span className="truncate">{s.short_description || tr("ספק בתחום")}</span>
                      </div>
                    </div>
                    <ChevronLeft className="h-4 w-4 text-[#19503e] shrink-0 ltr:rotate-180" aria-hidden="true"/>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Recommendations */}
        <div className="mt-6 mb-3 flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 text-amber-500" />
          <h3 className="text-[14px] font-extrabold text-foreground" style={{ fontFamily: URBANIST }}>{tr("מומלץ לבצע עכשיו")}
          </h3>
        </div>
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1">
          {current.recommendations.map((r) => (
            <div
              key={r.title}
              className="shrink-0 w-[160px] gb-premium-surface rounded-2xl p-3 border border-border shadow-sm"
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-[20px] mb-2"
                style={{ background: "#F0F9F6" }}
              >
                <CategoryIcon categoryId={r.catId} label={r.title} size={20} />
              </div>
              <div className="text-[12.5px] font-extrabold text-foreground leading-tight" style={{ fontFamily: URBANIST }}>
                {tr(r.title)}
              </div>
              <div className="text-[10.5px] text-muted-foreground mt-0.5 leading-tight">
                {tr(r.subtitle)}
              </div>
              <button onClick={() => navigate(`/resident/categories/${r.catId}`)} className="mt-2 min-h-11 text-[12px] font-semibold text-[#19503e] flex items-center gap-0.5">{tr("לצפייה")} <ChevronLeft className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Sticky budget card removed — budget is now an inline action button above */}

      {editInfoOpen && (
        <EditInfoModal
          info={info}
          saving={saving}
          onClose={() => setEditInfoOpen(false)}
          onSave={async (next) => {
            if (next.projectType === info.projectType) {
              if (await save({ info: next }, modalVersion.current)) setEditInfoOpen(false);
              return;
            }
            const list = getStagesFor(next.projectType);
            const index = calculateAutoIdx(list, completed);
            if (await save({ info: next, current_idx: 0, progress: progressFor(list, completed, index) }, modalVersion.current)) setEditInfoOpen(false);
          }}
          onReset={async () => {
            if (await save({ info: {}, schedule: {}, budget: [], budget_total: 0, tasks: {}, current_idx: 0, progress: {} }, modalVersion.current)) setEditInfoOpen(false);
          }}
        />
      )}


      {scheduleOpen && (
        <ScheduleModal
          schedule={schedule}
          stages={stages}
          onClose={() => setScheduleOpen(false)}
          onSave={async (next) => { if (await save({ schedule: next }, modalVersion.current)) setScheduleOpen(false); }}
        />
      )}

      {budgetOpen && (
        <BudgetModal
          budget={budget}
          budgetTotal={budgetTotal}
          readOnly={isViewer}
          onClose={() => setBudgetOpen(false)}
          onSave={async (items, total) => {
            if (await save({ budget: items, budget_total: total }, modalVersion.current)) setBudgetOpen(false);
          }}
        />
      )}

      <BottomNav role="resident" />
    </div>
  );
}

function InfoChip({
  icon, label, value, onClick,
}: { icon: React.ReactNode; label: string; value: string; onClick?: () => void }) {
  const { t: tr } = useLocale();
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      onClick={onClick}
      className={`bg-[#F0F9F6] rounded-xl px-2 py-2 text-center w-full ${onClick ? "active:scale-[0.97] transition-transform" : ""}`}
    >
      <div className="flex items-center justify-center gap-1 text-[#0E6B5A] mb-0.5">
        {icon}
        <span className="text-[10px] font-bold">{tr(label)}</span>
      </div>
      <div className="text-[11.5px] font-extrabold text-foreground truncate" style={{ fontFamily: URBANIST }}>
        {value}
      </div>
    </Comp>
  );
}

/* ===================== Edit Info Modal ===================== */

export function EditInfoModal({
  info, onClose, onSave, onReset, saving = false,
}: {
  info: ProjectInfo;
  saving?: boolean;
  onClose: () => void;
  onSave: (info: ProjectInfo) => void;
  onReset: () => void;
}) {
  const { t: tr, dir } = useLocale();
  const [form, setForm] = useState<ProjectInfo>({ ...info });
  const [step, setStep] = useState<1 | 2>(info.projectType ? 2 : 1);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const photoWork = useRef(false);
  const choosePhoto = async (file?: File) => {
    if (!file || photoWork.current || saving) return;
    photoWork.current = true;
    setPhotoBusy(true);
    try {
      const coverImage = await prepareProjectCover(file);
      setForm(prev => ({ ...prev, coverImage }));
    } catch {
      toast.error("לא ניתן לפתוח את התמונה. נסו תמונת JPG או PNG בגודל עד 25MB.");
    } finally {
      photoWork.current = false;
      setPhotoBusy(false);
    }
  };
  const closeForm = () => { if (saving || photoWork.current) return; if (JSON.stringify(form) === JSON.stringify(info) || window.confirm("לצאת בלי לשמור את השינויים?")) onClose(); };
  const set = <K extends keyof ProjectInfo>(k: K, v: ProjectInfo[K]) =>
    setForm((p) => ({ ...p, [k]: v }));

  const toggleScope = (id: string) => {
    const arr = form.scope ?? [];
    set("scope", arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  };

  const pickType = (t: ProjectType) => {
    set("projectType", t);
    setStep(2);
  };

  const handleSave = () => {
    if (saving || photoWork.current) return;
    onSave({
      ...form,
      name: (form.name || "").trim() || info.name,
      subtitle: (form.subtitle || "").trim(),
      manager: (form.manager || "").trim(),
      city: (form.city || "").trim(),
      address: (form.address || "").trim(),
    });
  };

  const t = form.projectType;
  const needsArea = t === "new_build" || t === "renovation" || t === "extension" || t === "mamad";
  const needsRooms = t === "new_build" || t === "renovation" || t === "extension";
  const needsFloors = t === "new_build" || t === "extension";
  const needsStandard = t === "new_build" || t === "renovation" || t === "extension";
  const needsScope = t === "renovation";
  const needsMamadType = t === "mamad";
  const needsUnits = t === "committee";
  const needsCommitteeService = t === "committee";
  const needsPointService = t === "point_service";

  const title = step === 1 ? "בחירת סוג הפרויקט" : "פרטי הפרויקט";

  return (
    <ModalShell title={title} onClose={closeForm}>
      {step === 1 ? (
        <div className="space-y-2">
          <p className="text-[12.5px] text-muted-foreground leading-snug mb-2">{tr("בחר/י את סוג הפרויקט כדי שנציג רק את השדות הרלוונטיים ואומדן ה-AI יהיה מדויק לתחום שלך.")}
          </p>
          {PROJECT_TYPES.map((pt) => {
            const sel = form.projectType === pt.key;
            return (
              <button
                key={pt.key}
                onClick={() => pickType(pt.key)}
                className="w-full flex items-center gap-3 p-3 rounded-2xl border-2 text-start active:scale-[0.99] transition"
                style={{
                  background: sel ? "#F0F9F6" : "#FFFFFF",
                  borderColor: sel ? BRAND : "#E5E7EB",
                }}
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: sel ? "#FFFFFF" : "#FAFAF7" }}
                  aria-hidden
                >
                  <pt.icon size={20} strokeWidth={1.75} className="text-[#0E6B5A]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13.5px] font-extrabold text-foreground" style={{ fontFamily: URBANIST }}>
                    {tr(pt.label)}
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{tr(pt.desc)}</div>
                </div>
                {sel && (
                  <span className="w-6 h-6 rounded-full flex items-center justify-center text-white shrink-0" style={{ background: BRAND }}>
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Section: סוג פרויקט (chips) */}
          <SectionTitle>{tr("סוג הפרויקט")}</SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {PROJECT_TYPES.map((pt) => {
              const sel = form.projectType === pt.key;
              return (
                <button
                  key={pt.key}
                  onClick={() => set("projectType", pt.key)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[12px] font-bold border transition active:scale-95"
                  style={{
                    background: sel ? BRAND : "#FFFFFF",
                    borderColor: sel ? BRAND : "#E5E7EB",
                    color: sel ? "#FFFFFF" : "#374151",
                  }}
                >
                  <pt.icon size={14} strokeWidth={1.9} aria-hidden />
                  <span>{tr(pt.label)}</span>
                </button>
              );
            })}
          </div>

          <SectionTitle>{tr("תמונת הפרויקט")}</SectionTitle>
          <div className="flex gap-3 items-center p-3 rounded-2xl border border-[#e3e0d5] bg-[#faf9f5]">
            <img
              src={projectCover(form.coverImage) ?? (t === "renovation" ? renovationPhoto : t === "committee" ? buildingPhoto : t === "mamad" ? "/assets/catalog-realistic/foundation.webp" : homePhoto)}
              alt={projectCover(form.coverImage) ? tr("תצוגה מקדימה של תמונת הפרויקט") : tr("תמונת ברירת המחדל")}
              className="w-24 h-24 rounded-xl object-cover shrink-0"
              width={96} height={96}
            />
            <div className="flex-1 min-w-0 space-y-2">
              <button type="button" disabled={photoBusy || saving} onClick={() => photoInput.current?.click()}
                className="w-full min-h-11 flex items-center justify-center gap-2 rounded-xl bg-[#19503e] text-white text-sm font-bold disabled:opacity-50">
                <ImagePlus size={17} aria-hidden />{photoBusy ? tr("מעבד תמונה…") : projectCover(form.coverImage) ? tr("החלפת תמונה") : tr("בחירת תמונה")}
              </button>
              <input ref={photoInput} type="file" accept="image/*" className="sr-only" tabIndex={-1}
                aria-label={tr("בחירת קובץ תמונת הפרויקט")} disabled={photoBusy || saving}
                onChange={e => { const file = e.currentTarget.files?.[0]; e.currentTarget.value = ""; void choosePhoto(file); }} />
              {projectCover(form.coverImage) && <button type="button" disabled={photoBusy || saving}
                onClick={() => setForm(prev => { const { coverImage: _, ...rest } = prev; return rest; })}
                className="w-full min-h-10 text-sm text-[#19503e] font-medium underline disabled:opacity-50">{tr("חזרה לתמונת ברירת המחדל")}</button>}
              <p className="text-xs text-[#59685e]">{tr("התמונה תופיע גם בדף הבית של הפרויקט.")}</p>
            </div>
          </div>

          {/* Section: מידע בסיסי */}
          <SectionTitle>{tr("מידע בסיסי")}</SectionTitle>
          <Field label={tr("שם הפרויקט")}>
            <TextInput
              value={form.name}
              onChange={(v) => set("name", v)}
              placeholder={tr("לדוגמה: הבית שלנו ברחוב הרצל")}
            />
          </Field>

          {/* Section: מיקום */}
          <SectionTitle>{tr("מיקום")}</SectionTitle>
          <Field label={tr("יישוב")}>
            <TextInput
              value={form.city ?? ""}
              onChange={(v) => set("city", v)}
              placeholder={tr("לדוגמה: תל אביב")}
            />
          </Field>
          <Field label={tr("כתובת (רשות)")}>
            <TextInput
              value={form.address ?? ""}
              onChange={(v) => set("address", v)}
              placeholder={tr("לדוגמה: הרצל 25, קומה 3")}
            />
          </Field>

          {/* Section: פרטים נוספים (collapsible) */}
          <button
            type="button"
            onClick={() => setShowAdvanced((s) => !s)}
            className="w-full flex items-center justify-between mt-2 py-2 border-t border-border text-[13px] font-extrabold text-[#0A5447]"
            style={{ fontFamily: URBANIST }}
          >
            <span className="flex items-center gap-1.5">
              <Settings className="h-4 w-4" strokeWidth={1.9} aria-hidden />{tr("פרטים נוספים")}
            </span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${showAdvanced ? "rotate-180" : ""}`}
            />
          </button>

          {showAdvanced && (
            <div className="space-y-3 pt-1">
              <Field label={tr("תיאור קצר (רשות)")}>
                <TextInput
                  value={form.subtitle}
                  onChange={(v) => set("subtitle", v)}
                  placeholder={tr("לדוגמה: דירת 4 חדרים עם מרפסת")}
                />
              </Field>
              <Field label={tr("מנהל הפרויקט")}>
                <TextInput
                  value={form.manager}
                  onChange={(v) => set("manager", v)}
                  placeholder={tr("לדוגמה: דנה כהן")}
                />
              </Field>
              <Field label={tr("תאריך יעד")}>
                <ProjectDateInput value={form.targetDate} onChange={(v) => set("targetDate", v)} />
              </Field>

              {needsArea && (
                <Field label={t === "mamad" ? tr("גודל ממ״ד (מ״ר)") : tr("שטח (מ״ר)")}>
                  <input
                    type="number" inputMode="numeric" min={1}
                    value={form.area ?? ""}
                    onChange={(e) => set("area", e.target.value ? Number(e.target.value) : undefined)}
                    placeholder={tr("לדוגמה: 120")}
                    className="w-full bg-[#FAFAF7] rounded-xl px-3 py-2 text-[13.5px] tabular-nums outline-none border border-border focus:border-[#0E6B5A] text-start"
                  />
                </Field>
              )}

              {needsRooms && (
                <Field label={tr("מספר חדרים")}>
                  <input
                    type="number" inputMode="numeric" min={1}
                    value={form.rooms ?? ""}
                    onChange={(e) => set("rooms", e.target.value ? Number(e.target.value) : undefined)}
                    placeholder={tr("לדוגמה: 4")}
                    className="w-full bg-[#FAFAF7] rounded-xl px-3 py-2 text-[13.5px] tabular-nums outline-none border border-border focus:border-[#0E6B5A] text-start"
                  />
                </Field>
              )}

              {needsFloors && (
                <Field label={tr("מספר קומות")}>
                  <input
                    type="number" inputMode="numeric" min={1}
                    value={form.floors ?? ""}
                    onChange={(e) => set("floors", e.target.value ? Number(e.target.value) : undefined)}
                    placeholder={tr("לדוגמה: 2")}
                    className="w-full bg-[#FAFAF7] rounded-xl px-3 py-2 text-[13.5px] tabular-nums outline-none border border-border focus:border-[#0E6B5A] text-start"
                  />
                </Field>
              )}

              {needsStandard && (
                <Field label={tr("רמת גמר")}>
                  <div className="grid grid-cols-3 gap-2">
                    {STANDARD_OPTS.map((o) => {
                      const sel = form.standard === o.id;
                      return (
                        <button
                          key={o.id}
                          onClick={() => set("standard", o.id)}
                          className="py-1.5 rounded-xl text-[12px] font-bold border-2 transition"
                          style={{
                            background: sel ? "#F0F9F6" : "#FFFFFF",
                            borderColor: sel ? BRAND : "#E5E7EB",
                            color: sel ? BRAND_DARK : "#374151",
                          }}
                        >
                          {tr(o.label)}
                        </button>
                      );
                    })}
                  </div>
                </Field>
              )}

              {needsScope && (
                <Field label={tr("היקף השיפוץ (ניתן לבחור כמה)")}>
                  <div className="flex flex-wrap gap-2">
                    {RENOVATION_SCOPE_OPTS.map((o) => {
                      const sel = (form.scope ?? []).includes(o.id);
                      return (
                        <button
                          key={o.id}
                          onClick={() => toggleScope(o.id)}
                          className="px-3 py-1.5 rounded-full text-[12px] font-bold border transition"
                          style={{
                            background: sel ? BRAND : "#FFFFFF",
                            borderColor: sel ? BRAND : "#E5E7EB",
                            color: sel ? "#FFFFFF" : "#374151",
                          }}
                        >
                          {tr(o.label)}
                        </button>
                      );
                    })}
                  </div>
                </Field>
              )}

              {needsMamadType && (
                <Field label={tr("סוג העבודה")}>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "new" as const, label: 'בניית ממ״ד חדש' },
                      { id: "upgrade" as const, label: "שדרוג קיים" },
                    ].map((o) => {
                      const sel = form.mamadType === o.id;
                      return (
                        <button
                          key={o.id}
                          onClick={() => set("mamadType", o.id)}
                          className="py-1.5 rounded-xl text-[12px] font-bold border-2 transition"
                          style={{
                            background: sel ? "#F0F9F6" : "#FFFFFF",
                            borderColor: sel ? BRAND : "#E5E7EB",
                            color: sel ? BRAND_DARK : "#374151",
                          }}
                        >
                          {tr(o.label)}
                        </button>
                      );
                    })}
                  </div>
                </Field>
              )}

              {needsUnits && (
                <Field label={tr("מס׳ יחידות דיור בבניין")}>
                  <input
                    type="number" inputMode="numeric" min={1}
                    value={form.units ?? ""}
                    onChange={(e) => set("units", e.target.value ? Number(e.target.value) : undefined)}
                    placeholder={tr("לדוגמה: 12")}
                    className="w-full bg-[#FAFAF7] rounded-xl px-3 py-2 text-[13.5px] tabular-nums outline-none border border-border focus:border-[#0E6B5A] text-start"
                  />
                </Field>
              )}

              {needsCommitteeService && (
                <Field label={tr("סוג השירות המבוקש")}>
                  <select
                    value={form.committeeService ?? ""}
                    onChange={(e) => set("committeeService", e.target.value || undefined)}
                    className="w-full bg-[#FAFAF7] rounded-xl px-3 py-2 text-[13.5px] outline-none border border-border focus:border-[#0E6B5A]"
                  >
                    <option value="">{tr("בחר/י…")}</option>
                    {COMMITTEE_SERVICES.map((s) => <option key={s} value={s}>{tr(s)}</option>)}
                  </select>
                </Field>
              )}

              {needsPointService && (
                <>
                  <Field label={tr("קטגוריית שירות")}>
                    <select
                      value={form.serviceCategory ?? ""}
                      onChange={(e) => set("serviceCategory", e.target.value || undefined)}
                      className="w-full bg-[#FAFAF7] rounded-xl px-3 py-2 text-[13.5px] outline-none border border-border focus:border-[#0E6B5A]"
                    >
                      <option value="">{tr("בחר/י…")}</option>
                      {POINT_SERVICE_CATS.map((s) => <option key={s} value={s}>{tr(s)}</option>)}
                    </select>
                  </Field>
                  <Field label={tr("פירוט קצר")}>
                    <TextInput
                      value={form.serviceDetails ?? ""}
                      onChange={(v) => set("serviceDetails", v)}
                      placeholder={tr("לדוגמה: החלפת דוד שמש")}
                    />
                  </Field>
                </>
              )}
            </div>
          )}
        </div>
      )}
      {step === 2 && (
        <>
          <ModalActions onCancel={closeForm} onSave={handleSave} disabled={photoBusy || saving} />
          <button
            disabled={photoBusy || saving}
            onClick={() => setConfirmReset(true)}
            className="mt-3 w-full flex items-center justify-center gap-1.5 py-2.5 rounded-2xl text-[13px] font-bold text-red-600 bg-red-50 border border-red-100 active:scale-[0.98]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="inline-flex items-center gap-1"><RefreshCw className="h-4 w-4" strokeWidth={1.9} aria-hidden />{tr("איפוס פרויקט")}</span>
          </button>
        </>
      )}

      {confirmReset && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center overflow-y-auto"
          dir={dir}
          style={{
            fontFamily: EPILOGUE,
            paddingTop: "max(16px, env(safe-area-inset-top))",
            paddingBottom: "calc(max(16px, env(safe-area-inset-bottom)) + 16px)",
            paddingLeft: 16,
            paddingRight: 16,
          }}
          onClick={() => setConfirmReset(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm gb-premium-surface rounded-3xl p-5 shadow-2xl my-auto max-h-full overflow-y-auto"
          >
            <div className="flex items-center gap-2 mb-2">
              <RefreshCw className="h-5 w-5 text-[#0E6B5A]" strokeWidth={1.8} aria-hidden />
              <h4 className="text-[15px] font-extrabold text-foreground" style={{ fontFamily: URBANIST }}>{tr("איפוס פרויקט")}
              </h4>
            </div>
            <p className="text-[12.5px] text-gray-600 leading-relaxed">{tr("האם אתה בטוח שברצונך לאפס את נתוני הפרויקט? פעולה זו תאפס את פרטי הפרויקט, אומדן ה-AI, שלבי הפרויקט ונתוני ניהול התקציב.")}
            </p>
            <div className="flex gap-2 mt-4 sticky bottom-0 bg-white pt-2">
              <button
                onClick={() => setConfirmReset(false)}
                className="flex-1 py-2.5 rounded-2xl text-[13.5px] font-bold text-gray-700 bg-gray-100 active:scale-[0.98]"
              >{tr("ביטול")}
              </button>
              <button
                onClick={() => { setConfirmReset(false); onReset(); }}
                className="flex-1 py-2.5 rounded-2xl text-[13.5px] font-extrabold text-white bg-red-600 active:scale-[0.98]"
                style={{ fontFamily: URBANIST }}
              >{tr("אפס פרויקט")}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

    </ModalShell>
  );
}


/* ===================== Schedule Modal ===================== */

export function ScheduleModal({
  schedule, stages, onClose, onSave,
}: {
  schedule: Record<string, ScheduleItem>;
  stages: Stage[];
  onClose: () => void;
  onSave: (s: Record<string, ScheduleItem>) => void;
}) {
  const { t: tr, dir } = useLocale();
  const [form, setForm] = useState<Record<string, ScheduleItem>>(() => {
    const next: Record<string, ScheduleItem> = {};
    stages.forEach((s) => {
      next[s.key] = schedule[s.key] || { start: "", end: "" };
    });
    return next;
  });

  const initialForm = useRef(form);
  const closeSchedule = () => {
    if (JSON.stringify(form) === JSON.stringify(initialForm.current) || window.confirm("לצאת בלי לשמור את השינויים?")) onClose();
  };
  const set = (key: string, field: keyof ScheduleItem, v: string) =>
    setForm((p) => ({ ...p, [key]: { ...p[key], [field]: v } }));

  return (
    <ModalShell title={tr("לוח זמנים — שלבי הפרויקט")} onClose={closeSchedule}
      footer={<ModalActions onCancel={closeSchedule} onSave={() => onSave(form)} />}>
      <div className="space-y-3">
        {stages.map((s) => (
          <div key={s.key} className="bg-[#FAFAF7] rounded-2xl p-3 border border-border">
            <div className="flex items-center gap-2 mb-2">
              <StageIcon stageKey={s.key} size={16} />
              <div className="text-[13px] font-extrabold text-foreground" style={{ fontFamily: URBANIST }}>
                {s.num}. {tr(s.title)}
              </div>
            </div>
            <div className="gb-project-date-grid">
              <Field label={tr("התחלה")}>
                <ProjectDateInput value={form[s.key].start} onChange={(v) => set(s.key, "start", v)} />
              </Field>
              <Field label={tr("סיום")}>
                <ProjectDateInput value={form[s.key].end} onChange={(v) => set(s.key, "end", v)} />
              </Field>
            </div>
          </div>
        ))}
      </div>
    </ModalShell>
  );
}

/* ===================== Budget Modal (Expense tracking) ===================== */

const EXPENSE_CATEGORIES = [
  "אלומיניום","חשמל","אינסטלציה","ריצוף","גבס","צבע","ריהוט","מטבח",
  "אמבטיה","גינון","בטון/שלד","גג","דלתות וחלונות","קבלן","מהנדס/אדריכל","אחר",
];

function BudgetModal({
  budget, budgetTotal, onClose, onSave, readOnly = false,
}: {
  budget: BudgetItem[];
  budgetTotal: number;
  readOnly?: boolean;
  onClose: () => void;
  onSave: (items: BudgetItem[], total: number) => void;
}) {
  const { t: tr, dir } = useLocale();
  const [items, setItems] = useState<BudgetItem[]>(budget);
  const [total, setTotal] = useState<string>(budgetTotal ? String(budgetTotal) : "");
  const [addOpen, setAddOpen] = useState(false);
  const [editTotal, setEditTotal] = useState(!budgetTotal);
  const onlyDigits = (v: string) => v.replace(/[^\d]/g, "");

  const totalNum = parseInt(total || "0", 10) || 0;
  const used = items.reduce((s, b) => s + (b.actual || 0), 0);
  const remaining = totalNum - used;
  const over = used > totalNum && totalNum > 0 ? used - totalNum : 0;

  const remove = (id: string) => {
    const next = items.filter((it) => it.id !== id);
    setItems(next);
  };

  const addExpense = (exp: BudgetItem) => {
    const next = [exp, ...items];
    setItems(next);
  };

  const handleClose = () => {
    onSave(items, totalNum);
  };
  const closeBudget = () => { if (readOnly || (JSON.stringify(items) === JSON.stringify(budget) && totalNum === budgetTotal) || window.confirm("לצאת בלי לשמור את השינויים?")) onClose(); };

  const fmt = (n: number) => `₪${Math.abs(n).toLocaleString()}`;

  return (
    <ModalShell title={tr("ניהול תקציב")} onClose={closeBudget}>
      {/* Summary */}
      <div
        className="rounded-2xl p-4 mb-3 text-white"
        style={{ background: `linear-gradient(135deg, ${BRAND} 0%, ${BRAND_DARK} 100%)` }}
      >
        {editTotal && !readOnly ? (
          <div>
            <label className="block text-[11px] font-bold opacity-90 mb-1">{tr("תקציב כולל (₪)")}</label>
            <div className="flex gap-2">
              <input
                type="text" inputMode="numeric" dir="ltr" autoFocus
                value={total}
                onChange={(e) => setTotal(onlyDigits(e.target.value))}
                placeholder="0"
                className="flex-1 bg-white/95 text-foreground rounded-xl px-3 py-2 text-[15px] font-extrabold tabular-nums outline-none text-start"
              />
              <button
                onClick={() => setEditTotal(false)}
                className="px-4 rounded-xl gb-premium-surface text-[#0E6B5A] text-[13px] font-extrabold active:scale-95"
              >{tr("שמור")}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <span className="text-[12px] opacity-90">{tr("תקציב כולל")}</span>
              {!readOnly && <button
                onClick={() => setEditTotal(true)}
                className="text-[11px] font-bold bg-white/15 px-2 py-0.5 rounded-full active:scale-95"
              >{tr("עריכה")}
              </button>}
            </div>
            <div className="text-[24px] font-extrabold tabular-nums leading-tight" style={{ fontFamily: URBANIST }}>
              {fmt(totalNum)}
            </div>
            <div className="grid grid-cols-3 gap-2 mt-3">
              <SummaryChip label={tr("הוצאות")} value={fmt(used)} />
              <SummaryChip label={remaining >= 0 ? tr("יתרה") : tr("חריגה")} value={fmt(remaining)} tone={remaining < 0 ? "warn" : "ok"} />
              <SummaryChip label={tr("פריטים")} value={String(items.length)} />
            </div>
            {over > 0 && (
              <div className="mt-2 text-[11.5px] bg-white/15 rounded-lg px-2 py-1.5 text-center">{tr("חריגה של {amount} מהתקציב").replace("{amount}", fmt(over))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Add expense button */}
      {!readOnly && <button
        onClick={() => setAddOpen(true)}
        className="w-full flex items-center justify-center gap-2 text-[14px] font-extrabold text-white rounded-2xl py-3 mb-3 active:scale-[0.98]"
        style={{ background: BRAND, fontFamily: URBANIST }}
      >
        <Plus className="h-4 w-4" />{tr("הוסף הוצאה")}
      </button>}

      {/* Expenses list */}
      {items.length === 0 ? (
        <div className="text-center py-8 text-[13px] text-muted-foreground">{tr("עדיין לא נוספו הוצאות.")}
          {!readOnly && <span>{tr("לחצו על \"הוסף הוצאה\" כדי להתחיל.")}</span>}
        </div>
      ) : (
        <div className="space-y-1.5">
          {items.map((it) => (
            <div key={it.id} className="flex items-center gap-3 gb-premium-surface rounded-2xl p-3 border border-border">
              <div className="flex-1 min-w-0">
                <div className="text-[13.5px] font-extrabold text-foreground truncate" style={{ fontFamily: URBANIST }}>
                  {it.label}
                </div>
                <div className="text-[11px] text-muted-foreground truncate">
                  {[it.category, it.date ? formatDateShort(it.date) : null].filter(Boolean).join(" · ") || "—"}
                </div>
              </div>
              <div className="text-[14px] font-extrabold tabular-nums text-[#0A5447] shrink-0">
                {fmt(it.actual || 0)}
              </div>
              {!readOnly && <button
                onClick={() => remove(it.id)}
                className="w-8 h-8 rounded-full bg-red-50 text-red-500 flex items-center justify-center active:scale-95 shrink-0"
                aria-label={tr("מחיקה")}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>}
            </div>
          ))}
        </div>
      )}

      <p className="text-[11px] text-gray-400 text-center mt-4">{tr("התקציב מתעדכן לפי העסקאות וההוצאות שלך")}
      </p>

      {!readOnly && <ModalActions onCancel={closeBudget} onSave={handleClose} />}
      {!readOnly && addOpen && (
        <AddExpenseSheet
          onClose={() => setAddOpen(false)}
          onAdd={(exp) => { addExpense(exp); setAddOpen(false); }}
        />
      )}
    </ModalShell>
  );
}

function SummaryChip({ label, value, tone = "ok" }: { label: string; value: string; tone?: "ok" | "warn" }) {
  const { t: tr, dir } = useLocale();
  return (
    <div className={`rounded-xl px-2 py-1.5 text-center ${tone === "warn" ? "bg-white/25" : "bg-white/15"}`}>
      <div className="text-[10px] opacity-90">{tr(label)}</div>
      <div className="text-[13px] font-extrabold tabular-nums leading-tight mt-0.5">{value}</div>
    </div>
  );
}

function AddExpenseSheet({
  onClose, onAdd,
}: { onClose: () => void; onAdd: (e: BudgetItem) => void }) {
  const { t: tr, dir } = useLocale();
  const [label, setLabel] = useState("");
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");
  const onlyDigits = (v: string) => v.replace(/[^\d]/g, "");
  const amt = parseInt(amount || "0", 10) || 0;
  const canSave = label.trim().length > 0 && amt > 0;

  return createPortal(
    <div
      dir={dir}
      className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center"
      onClick={onClose}
      style={{ fontFamily: EPILOGUE }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md gb-premium-surface rounded-t-3xl sm:rounded-3xl max-h-[85dvh] flex flex-col"
      >
        <div className="flex items-center justify-between p-5 pb-3 shrink-0">
          <h3 className="text-[16px] font-extrabold text-foreground" style={{ fontFamily: URBANIST }}>{tr("הוסף הוצאה")}
          </h3>
          <button
            onClick={onClose}
            className="tap-target w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center active:scale-95"
            aria-label={tr("סגירה")}
          >
            <X className="h-4 w-4 text-gray-600" />
          </button>
        </div>
        <div
          className="flex-1 overflow-y-auto min-h-0 px-5 space-y-3"
          style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 24px)" }}
        >
          <Field label={tr("שם ההוצאה")}>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={tr("לדוגמה: אלומיניום")}
              className="w-full bg-[#FAFAF7] rounded-xl px-3 py-2.5 text-[14px] outline-none border border-border focus:border-[#0E6B5A]"
            />
          </Field>
          <Field label={tr("קטגוריה")}>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-[#FAFAF7] rounded-xl px-3 py-2.5 text-[14px] outline-none border border-border focus:border-[#0E6B5A]"
            >
              {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{tr(c)}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label={tr("סכום (₪)")}>
              <input
                type="text" inputMode="numeric" dir="ltr"
                value={amount}
                onChange={(e) => setAmount(onlyDigits(e.target.value))}
                placeholder="0"
                className="w-full bg-[#FAFAF7] rounded-xl px-3 py-2.5 text-[14px] tabular-nums outline-none border border-border focus:border-[#0E6B5A] text-start"
              />
            </Field>
            <Field label={tr("תאריך")}>
              <ProjectDateInput value={date} onChange={setDate} />
            </Field>
          </div>
          <Field label={tr("הערה / קבלה (לא חובה)")}>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder={tr("מס' קבלה, פרטים נוספים…")}
              className="w-full bg-[#FAFAF7] rounded-xl px-3 py-2.5 text-[13px] outline-none border border-border focus:border-[#0E6B5A] resize-none"
            />
          </Field>
          <div className="flex gap-2 pt-1">
            <button
              onClick={onClose}
              className="flex-1 py-3 rounded-2xl text-[14px] font-bold text-gray-700 bg-gray-100 active:scale-[0.98]"
            >{tr("ביטול")}
            </button>
            <button
              disabled={!canSave}
              onClick={() => onAdd({
                id: uid(),
                label: label.trim(),
                category,
                planned: 0,
                actual: amt,
                date,
                note: note.trim() || undefined,
              })}
              className="flex-1 py-3 rounded-2xl text-[14px] font-extrabold text-white active:scale-[0.98] disabled:opacity-50"
              style={{ background: BRAND, fontFamily: URBANIST }}
            >{tr("שמור הוצאה")}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}


/* ===================== Shared bits ===================== */

function ModalShell({
  title, children, onClose, footer,
}: { title: string; children: React.ReactNode; onClose: () => void; footer?: React.ReactNode }) {
  const { t: tr, dir } = useLocale();
  const titleId = useId();
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, []);
  return createPortal(
    <div
      dir={dir}
      className="gb-project-modal-overlay fixed inset-0 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center"
      onClick={onClose}
      style={{ fontFamily: EPILOGUE }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog" aria-modal="true" aria-labelledby={titleId}
        className="gb-project-modal-sheet w-full sm:max-w-md gb-premium-surface rounded-t-3xl sm:rounded-3xl max-h-[85dvh] flex flex-col"
      >
        <div className="flex items-center justify-between gap-3 p-5 pb-3 shrink-0">
          <h3 id={titleId} className="text-[16px] font-extrabold text-foreground" style={{ fontFamily: URBANIST }}>
            {title}
          </h3>
          <button
            onClick={onClose}
            className="tap-target w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center active:scale-95"
            aria-label={tr("סגירה")}
          >
            <X className="h-4 w-4 text-gray-600" />
          </button>
        </div>
        <div
          className="gb-project-modal-scroll flex-1 overflow-y-auto min-h-0 px-5"
          style={{ paddingBottom: footer ? 16 : "calc(env(safe-area-inset-bottom, 0px) + 16px)", WebkitOverflowScrolling: "touch" }}
        >
          {children}
        </div>
        {footer && <div className="gb-project-modal-footer shrink-0 px-5">{footer}</div>}
      </div>
    </div>, document.body
  );
}

function ProjectDateInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { t: tr, language } = useLocale();
  // The native control covers the entire visual field so iOS opens its own date picker.
  // Its intrinsic WebKit width never participates in the surrounding grid.
  const date = value ? new Date(value + "T00:00:00Z") : null;
  const formatted = date && !Number.isNaN(date.valueOf())
    ? new Intl.DateTimeFormat(language, { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(date)
    : "";
  return (
    <span className="gb-project-date-control">
      <span className="gb-project-date-display" aria-hidden="true">
        <Calendar className="h-4 w-4 shrink-0 text-[#0E6B5A]" />
        <span className={formatted ? "gb-project-date-value" : "gb-project-date-placeholder"}>{formatted || tr("לא הוגדר")}</span>
      </span>
      <input type="date" value={value || ""} onChange={e => onChange(e.target.value)}
        onClick={e => { try { e.currentTarget.showPicker?.(); } catch { /* native focus/picker remains usable */ } }}
        className="gb-project-date-native" />
    </span>
  );
}

function ModalActions({ onCancel, onSave, disabled = false }: { onCancel: () => void; onSave: () => void; disabled?: boolean }) {
  const { t: tr, dir } = useLocale();
  return (
    <div className="flex gap-2 mt-5">
      <button
        onClick={onCancel}
        disabled={disabled}
        className="flex-1 disabled:opacity-50 py-3 rounded-2xl text-[14px] font-bold text-gray-700 bg-gray-100 active:scale-[0.98]"
      >{tr("ביטול")}
      </button>
      <button
        onClick={onSave}
        disabled={disabled}
        className="flex-1 disabled:opacity-50 py-3 rounded-2xl text-[14px] font-extrabold text-white active:scale-[0.98]"
        style={{ background: BRAND, fontFamily: URBANIST }}
      >{tr("שמירה")}
      </button>
    </div>
  );
}

function TextInput({
  value, onChange, placeholder,
}: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full bg-[#FAFAF7] rounded-xl px-3 py-2 text-[13.5px] outline-none border border-border focus:border-[#0E6B5A] placeholder:text-gray-400"
    />
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  const { t: tr, dir } = useLocale();
  return (
    <label className="block min-w-0">
      <span className="block text-[11.5px] font-bold text-gray-600 mb-1">{tr(label)}</span>
      {children}
    </label>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="pt-1">
      <div
        className="text-[11.5px] font-extrabold text-[#0A5447] uppercase tracking-wide"
        style={{ fontFamily: URBANIST }}
      >
        {children}
      </div>
      <div className="mt-1 h-px bg-gradient-to-l from-[#0E6B5A]/20 to-transparent" />
    </div>
  );
}
