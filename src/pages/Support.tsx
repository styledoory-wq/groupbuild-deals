import { Link } from "react-router-dom";
import { Mail, MessageCircle, HelpCircle } from "lucide-react";
import { useApp } from "@/store/AppStore";
import { useSupportWhatsapp } from "@/hooks/useSupportContact";
import { normalizeWhatsappUrl } from "@/lib/whatsapp";
import { Seo } from "@/components/seo/Seo";
import { SupplierPage, SupplierScope, SupplierSection } from "@/components/supplier/SupplierUI";

type Faq = { q: string; a: string };

const RESIDENT_FAQS: Faq[] = [
  { q: "מה זה GroupBuild?", a: "פלטפורמה לרכישות קבוצתיות לדיירים בפרויקטים חדשים — חיסכון משמעותי על מוצרים ושירותים לבית." },
  { q: "איך מצטרפים לעסקה?", a: "נכנסים לאפליקציה, בוחרים פרויקט וקטגוריה, מעיינים בעסקאות זמינות ולוחצים \"הצטרף\". בעת ההצטרפות משלמים דמי השתתפות לפי מחיר העסקה." },
  { q: "מהם דמי השתתפות?", a: "דמי השתתפות הם תשלום חד-פעמי לפלטפורמה עבור ניהול הקבוצה ושמירת המקום. הסכום נקבע לפי מדרגות מחיר העסקה ומוצג לפני התשלום." },
  { q: "איך מבטלים חשבון?", a: "אפשר למחוק חשבון ישירות מהמסך \"החשבון שלי\", או לשלוח בקשה ל-support@groupbuild.co.il." },
  { q: "האם השירות בתשלום?", a: "השימוש באפליקציה חינמי לדיירים. בעת הצטרפות לעסקאות קבוצתיות נגבים דמי השתתפות לפי מדרגות מחיר." },
];

const SUPPLIER_FAQS: Faq[] = [
  { q: "איך מפרסמים הצעה חדשה?", a: "מהמסך \"ההצעות שלי\" לוחצים על \"הצעה חדשה\", בוחרים סוג הצעה, ממלאים את הפרטים בשלושה שלבים ומפרסמים." },
  { q: "איך מקבלים לידים מדיירים?", a: "לידים רלוונטיים מגיעים ל\"תיבת הביקושים\" שלך על פי הקטגוריות ואזורי השירות שהגדרת בפרופיל הספק." },
  { q: "מה זו רכישה קבוצתית ואיך זה עובד?", a: "הצעה מסוג רכישה קבוצתית מציגה מדרגות מחיר לפי כמות מצטרפים. ככל שיותר דיירים מצטרפים, כך המחיר יורד לכולם." },
  { q: "איך עורכים או משביתים הצעה קיימת?", a: "במסך \"ההצעות שלי\" לוחצים על ההצעה, ומשם ניתן לערוך תוכן, מחיר ואזורי שירות, או להעביר להצעה למצב לא-פעיל." },
  { q: "איך מקבלים אישור ספק?", a: "לאחר השלמת פרטי העסק והעלאת מסמכים, הצוות שלנו בודק את הפרטים ומאשר את החשבון בדרך כלל תוך 1–2 ימי עסקים." },
  { q: "איך מקבלים תשלום על עסקאות שנסגרו?", a: "התשלומים מרוכזים במסך \"הכנסות\", כולל פירוט עמלות הפלטפורמה ומועדי העברה." },
  { q: "מהם דמי ההשתתפות של הדיירים?", a: "דיירים משלמים דמי השתתפות לפלטפורמה לפי מדרגות מחיר העסקה. התשלום מאפשר הצטרפות לעסקה ואינו מהווה מקדמה לספק." },
  { q: "איך מקבלים תמיכה טכנית?", a: "אפשר לפנות בוואטסאפ או במייל support@groupbuild.co.il — צוות התמיכה מגיב בימי עסקים תוך 24 שעות." },
];

export default function Support() {
  const { user } = useApp();
  const audience: "supplier" | "resident" = user?.role === "supplier" ? "supplier" : "resident";
  const faqs = audience === "supplier" ? SUPPLIER_FAQS : RESIDENT_FAQS;
  const waNumber = useSupportWhatsapp();
  const waUrl = normalizeWhatsappUrl(waNumber) ?? "https://wa.me/972526247941";

  if (audience === "supplier") return (
    <SupplierScope>
      <SupplierPage title="תמיכה ועזרה" subtitle="כל מה שצריך כדי להמשיך לעבוד" back="/supplier/account" narrow>
        <Seo title="תמיכה לספקים | GroupBuild" description="שאלות נפוצות ותמיכה לספקים" path="/support" />
        <SupplierSection title="יצירת קשר">
          <div className="sp-grid sp-grid--2">
            <a href="mailto:support@groupbuild.co.il" className="sp-card sp-row"><Mail aria-hidden="true" /><span className="sp-row__body"><strong>אימייל</strong><span dir="ltr">support@groupbuild.co.il</span></span></a>
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="sp-card sp-row"><MessageCircle aria-hidden="true" /><span className="sp-row__body"><strong>WhatsApp</strong><span>צ'אט עם צוות התמיכה</span></span></a>
          </div>
        </SupplierSection>
        <SupplierSection title="שאלות נפוצות">
          <div className="sp-card sp-divided">
            {SUPPLIER_FAQS.map(f => <details key={f.q} className="p-4"><summary className="font-bold text-sm cursor-pointer min-h-9">{f.q}</summary><p className="text-sm text-muted-foreground leading-relaxed mt-2">{f.a}</p></details>)}
          </div>
        </SupplierSection>
        <Link to="/privacy" className="sp-link">מדיניות פרטיות</Link>
      </SupplierPage>
    </SupplierScope>
  );
  return (
    <div dir="rtl" className="min-h-screen bg-background text-foreground">
      <Seo title={"תמיכה ועזרה | GroupBuild"} description={"שאלות נפוצות, פרטי יצירת קשר וערוצי תמיכה עבור דיירים וספקים בפלטפורמת GroupBuild."} path="/support" />
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="font-bold text-lg">GroupBuild</Link>
          <nav className="flex gap-4 text-sm">
            <Link to="/privacy" className="hover:underline">פרטיות</Link>
            <Link to="/" className="hover:underline">דף הבית</Link>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-3xl space-y-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">תמיכה ועזרה</h1>
          <p className="text-muted-foreground">אנחנו כאן בשבילך. בחר את הדרך הנוחה ביותר לפנייה.</p>
        </div>

        <section className="grid sm:grid-cols-2 gap-4">
          <a href="mailto:support@groupbuild.co.il" className="border rounded-lg p-5 hover:bg-accent transition flex items-start gap-3">
            <Mail className="text-primary shrink-0 mt-1" />
            <div>
              <h3 className="font-semibold mb-1">אימייל</h3>
              <p className="text-sm text-muted-foreground">support@groupbuild.co.il</p>
              <p className="text-xs text-muted-foreground mt-1">מענה תוך 24 שעות בימי עסקים</p>
            </div>
          </a>

          <a href={waUrl} target="_blank" rel="noopener noreferrer" className="border rounded-lg p-5 hover:bg-accent transition flex items-start gap-3">
            <MessageCircle className="text-primary shrink-0 mt-1" />
            <div>
              <h3 className="font-semibold mb-1">WhatsApp</h3>
              <p className="text-sm text-muted-foreground">צ'אט מהיר עם הצוות</p>
              <p className="text-xs text-muted-foreground mt-1">א'-ה' 9:00-18:00</p>
            </div>
          </a>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold flex items-center gap-2">
            <HelpCircle className="text-primary" /> שאלות נפוצות
            <span className="text-xs font-medium text-muted-foreground mr-1">
              (לדיירים)
            </span>
          </h2>

          <div className="space-y-4">
            {faqs.map((f) => (
              <div key={f.q} className="border rounded-lg p-4">
                <h3 className="font-semibold mb-1">{f.q}</h3>
                <p className="text-sm text-muted-foreground">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-2 border-t pt-6">
          <h2 className="text-xl font-semibold">פרטי החברה</h2>
          <p className="text-sm text-muted-foreground">GroupBuild · ישראל</p>
          <p className="text-sm text-muted-foreground">אימייל: support@groupbuild.co.il</p>
        </section>
      </main>

      <footer className="border-t mt-12 py-6 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} GroupBuild · <Link to="/privacy" className="hover:underline">מדיניות פרטיות</Link>
      </footer>
    </div>
  );
}
