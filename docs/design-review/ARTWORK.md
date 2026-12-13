# Reference artwork

The approved reference is implemented with emerald #034530, warm ivory #F5F0E7 and brass #C5A052. These are standalone production assets, not a screenshot of a mockup.

97 new images were generated with the built-in image generator on 2026-12-13. Six existing approved subjects from merged #104 were retained and made local. No Lovable generation or editing credits were used. The original GroupBuild logo and actual supplier/deal photographs are preserved. Generic fallback images are labelled as illustrations on deal screens.

All 301 current category IDs, including every taxonomy depth, have an explicit semantic mapping in src/lib/catalogArtworkMap.json. Related services reuse relevant imagery; there are 103 distinct subjects, not 301 unique renders. Every new-build, renovation and shared-building stage has a relevant subject.

Common generation brief: one recognizable real-world service/object; photorealistic PBR materials, three-quarter perspective, warm ivory studio setting, soft natural contact shadows, restrained emerald/oak/brass accents; no text, logos, UI, collage or invented product branding. Project and workspace covers use architectural scenes; savings uses gold coins on emerald.

Production format: WebP, 640px maximum (quality 83) plus 320px mobile variants (quality 79). Optimization only resizes/encodes; it does not change the composition. Total full-size assets: 4.83 MB. Each full-size catalog image is below 160 KB. Both variants are checked into public/assets/catalog-realistic.

Reproduction: pass a JSON array of {name,src} original file paths to node scripts/prepare-reference-assets.mjs manifest.json. All runtime assets are already checked in; generation is not required to build or deploy.

| Subject / filename | Origin | Current categories using this subject |
| --- | --- | --- |
| accessibility.webp | Generated 2026-12-13 | יועץ נגישות |
| acoustic.webp | Generated 2026-12-13 | בידוד תרמי/אקוסטי · יועץ אקוסטיקה · תקרות אקוסטיות |
| aircon.webp | Generated 2026-12-13 | אחזקת מיזוג · מהנדס מיזוג/אינסטלציה · מזגן עילי/מפוצל · מיזוג VRF · מיזוג אוויר · מיזוג וחימום · שירות ותחזוקת מזגנים |
| appraisal.webp | Generated 2026-12-13 | שמאות · שמאי מקרקעין · שמאי נזקים/ביטוח |
| bath-cabinet.webp | Generated 2026-12-13 | ארונות אמבט |
| bathroom.webp | Generated 2026-12-13 | אמבטיה · אמבטיה ושירותים · ג׳קוזי ואמבט · שיפוץ אמבטיה |
| battery.webp | Generated 2026-12-13 | סוללות אגירה |
| bedroom.webp | Generated 2026-12-13 | מזרנים · מיטות · ריהוט לחדר שינה · שידות |
| building.webp | Generated 2026-12-13 | חיפוי חזיתות · קבלן תמ״א 38 |
| business.webp | Generated 2026-12-13 | Project / stage / workspace artwork |
| carpentry.webp | Generated 2026-12-13 | נגרות · נגרות ומוצרים · נגרות מותאמת אישית · נגרות מותאמת אישית · עץ ולוחות · ריהוט מובנה |
| chair.webp | Generated 2026-12-13 | כיסאות · כיסאות ארגונומיים |
| cladding.webp | Generated 2026-12-13 | חיפוי אבן · חיפוי עץ · חיפויי קיר · פאנלים תלת־מימד |
| cleaning.webp | Generated 2026-12-13 | ליטוש וחידוש רצפה · ניקוי חזיתות/סנפלינג · ניקוי מיכלי מים · ניקיון · ניקיון ותברואה · פוליש ותחזוקת רצפות |
| closet.webp | Generated 2026-12-13 | ארון וורדרוב · ארונות · ארונות בגדים · ארונות הזזה · ארונות קיר |
| concrete.webp | Generated 2026-12-13 | יציקת בטון |
| crane.webp | Generated 2026-12-13 | השכרת מנופים · מנופים · ציוד ותשתיות · ציוד כבד ותשתיות |
| curtains.webp | Generated 2026-12-13 | וילונות |
| demolition.webp | Generated 2026-12-13 | הריסות ופינוי |
| desk.webp | Generated 2026-12-13 | ריהוט משרדי · שולחנות עבודה |
| dining.webp | Generated 2026-12-13 | ריהוט לפינת אוכל · שולחנות אוכל |
| doors.webp | Generated 2026-12-13 | דלתות · דלתות פנים |
| drainage.webp | Generated 2026-12-13 | פתיחת סתימות |
| drilling.webp | Generated 2026-12-13 | קידוחים · קידוחים ודיפון |
| ducted-ac.webp | Generated 2026-12-13 | מיזוג מרכזי |
| electrical.webp | Generated 2026-12-13 | אחזקת חשמל · התקנת חשמל · חומרי חשמל · חשמל · חשמל ותקשורת · חשמלאי חירום 24/7 · מהנדס חשמל · שדרוג לוח חשמל |
| elevator.webp | Generated 2026-12-13 | אחזקת מעליות |
| engineer.webp | Generated 2026-12-13 | הנדסה ויעוץ · מהנדס אזרחי · מהנדס מבנים · מהנדסים |
| entrance.webp | Generated 2026-12-13 | בקרת כניסה · דלת כניסה · דלת פלדה/רב־בריח · דלתות אש |
| envelope.webp | Retained from #104 | מעטפת · מעטפת ואיטום |
| ev-charging.webp | Generated 2026-12-13 | טעינת רכב חשמלי · עמדות טעינה לרכב |
| excavation.webp | Generated 2026-12-13 | חפירות ועפר · עבודות עפר וניקוז |
| fence.webp | Generated 2026-12-13 | גדרות ושערים · גדרות ושערים · גדרות מתכת · גדרות עץ · שערים אוטומטיים |
| finishes.webp | Retained from #104 | גמרים ועיצוב פנים · הום סטיילינג · ייעוץ עיצוב · עיצוב פנים · עיצוב פנים מלא |
| fire.webp | Generated 2026-12-13 | גילוי אש וספרינקלרים · גילוי אש/עשן · יועץ בטיחות אש · ספרינקלרים |
| flooring.webp | Generated 2026-12-13 | PVC/ויניל · אפוקסי מיקרו־טופינג · אריחי קיר · גרניט פורצלן · קרמיקה · קרמיקה וחיפויים · ריצוף · ריצוף וחיפוי |
| formwork.webp | Generated 2026-12-13 | טפסנות |
| foundation.webp | Generated 2026-12-13 | בנייה ושלד · בנייה טרומית · יסודות · ממ״דים · שלד · שלד ובטון |
| fountain.webp | Generated 2026-12-13 | מזרקות ומים נוי |
| garden.webp | Generated 2026-12-13 | גינון · גינון והשקיה · דשא סינטטי · שתילה וגינון · תחזוקת גינה |
| gas.webp | Generated 2026-12-13 | גז · התקנת גז · יועץ גז |
| generator.webp | Generated 2026-12-13 | השכרת גנרטורים |
| glass.webp | Generated 2026-12-13 | זכוכית ומראות |
| green-building.webp | Generated 2026-12-13 | יועץ בנייה ירוקה |
| gypsum.webp | Generated 2026-12-13 | בנייה קלה · גבס ובנייה קלה · גבס ופרופילים · קירות גבס · תקרות גבס |
| handover.webp | Retained from #104 | טופס 4 ומסירה |
| heatpump.webp | Generated 2026-12-13 | משאבת חום |
| house.webp | Generated 2026-12-13 | קבלן מפתח · קבלן ראשי · קבלנות · קבלנים ראשיים |
| inspection.webp | Generated 2026-12-13 | בדיקות ושמאות · בדיקת רטיבות/עובש · בדיקת תרמוגרפיה · בדק בית · בדק בית לפני רכישה · בדק בית מסירת דירה · תיקוני בדק ואחריות |
| irrigation.webp | Generated 2026-12-13 | השקיה · מערכות השקיה |
| keys.webp | Generated 2026-12-13 | מנעולנים |
| kids-room.webp | Generated 2026-12-13 | מיטות ילדים · ריהוט לחדרי ילדים · שולחנות כתיבה |
| kitchen.webp | Generated 2026-12-13 | מטבח בהזמנה אישית · מטבחים · מטבחים וארונות · שיפוץ מטבח |
| kitchen-bath.webp | Generated 2026-12-13 | Project / stage / workspace artwork |
| lighting.webp | Generated 2026-12-13 | גופי תאורה · תאורה וטקסטיל · תאורה חכמה · תאורת גן |
| maintenance.webp | Generated 2026-12-13 | הנדימן/תיקונים כלליים · שירותים לדייר וועד · שירותים לדייר/ועד |
| management.webp | Generated 2026-12-13 | אחזקה ושירותי בניין · אחזקת מבנה · ניהול ועד בית |
| modular-kitchen.webp | Generated 2026-12-13 | מטבח מודולרי |
| moving.webp | Generated 2026-12-13 | הובלות ואריזה · הובלת חומרים כבדים |
| network.webp | Generated 2026-12-13 | טלוויזיה/לוויין · תקשורת ורשתות · תשתיות רשת/סיב |
| outdoor.webp | Retained from #104 | אדריכלות נוף · פיתוח חוץ · פיתוח חוץ וגינון · פיתוח חוץ ופרגולות · ריצוף חוץ/משטחים · תכנון גינה |
| outdoor-furniture.webp | Generated 2026-12-13 | מיטות שיזוף · סטים לגינה · ריהוט גן ומרפסת |
| paint.webp | Generated 2026-12-13 | טיח דקורטיבי · צביעת חוץ · צביעת מבנים/חדרי מדרגות · צביעת פנים · צבע וחומרי גמר · צבע וטיח · קירות וצבע |
| parquet.webp | Generated 2026-12-13 | דקים · פרקט · פרקט עץ/למינציה |
| pergola.webp | Generated 2026-12-13 | ברביקיו/מטבח חוץ · מטבח חוץ ופרגולה · סככות רכב · פרגולות |
| permits.webp | Generated 2026-12-13 | היתר בנייה חדש · היתר תוספת/הרחבה · היתרי בנייה · הסדרות טאבו וגושים · רישוי ופיקוח |
| pest.webp | Generated 2026-12-13 | הדברה |
| planning.webp | Retained from #104 | אדריכלות · אדריכלות מגורים · אדריכלות מסחרית · הדמיות 3D · תכנון ועיצוב · תכנון ורישוי |
| plumbing.webp | Generated 2026-12-13 | אחזקת אינסטלציה · אינסטלטור חירום · אינסטלציה · אינסטלציה ומים · התקנת אינסטלציה · חומרי אינסטלציה · תיקוני אינסטלציה |
| pool.webp | Generated 2026-12-13 | בניית בריכה · בריכות · בריכות ומים · תחזוקת בריכה |
| post-cleaning.webp | Generated 2026-12-13 | ניקיון לאחר בנייה · ניקיון לאחר שיפוץ |
| pre-plan.webp | Retained from #104 | יועצים מקצועיים |
| renovation.webp | Generated 2026-12-13 | אדריכלות שיפוצים · קבלן שיפוצים |
| rental.webp | Generated 2026-12-13 | השכרת ציוד · השכרת ציוד |
| roofing.webp | Generated 2026-12-13 | גגות ורעפים · גגות ורעפים |
| rug.webp | Generated 2026-12-13 | שטיחים |
| safety.webp | Generated 2026-12-13 | יועץ בטיחות · ציוד בטיחות |
| sanitary.webp | Generated 2026-12-13 | כלים סניטריים |
| savings.webp | Generated 2026-12-13 | Project / stage / workspace artwork |
| scaffolding.webp | Generated 2026-12-13 | גידור אתר וניהול · השכרת פיגומים · פיגומים |
| security.webp | Generated 2026-12-13 | אזעקות · אינטרקום · ביטחון ובטיחות · מערכות ביטחון · מצלמות אבטחה |
| shower.webp | Generated 2026-12-13 | מקלחונים |
| shutters.webp | Generated 2026-12-13 | אלומיניום ותריסים · רשתות נגד יתושים · תריסים · תריסים חשמליים חכמים |
| smart-home.webp | Generated 2026-12-13 | אחזקת בית חכם · בית חכם · בית חכם · שליטה קולית · תכנון והתקנת בית חכם |
| sofa.webp | Generated 2026-12-13 | יחידות טלוויזיה/סלון · מזנוני טלוויזיה · ספות · רהיטים וריהוט · ריהוט לסלון · שולחנות סלון |
| soil.webp | Generated 2026-12-13 | יועץ קרקע |
| solar.webp | Generated 2026-12-13 | אנרגיה סולארית · מערכות סולאריות · מערכת פוטו־וולטאית · שטיפת פאנלים · תחזוקה סולארית |
| stairs.webp | Generated 2026-12-13 | מדרגות עץ |
| steel.webp | Generated 2026-12-13 | ברזל וקונסטרוקציה · ברזלנות · קונסטרוקציית פלדה |
| stone.webp | Generated 2026-12-13 | שיש ואבן טבעית |
| sun-heater.webp | Generated 2026-12-13 | דוד שמש |
| supervision.webp | Generated 2026-12-13 | בקרת איכות · פיקוח בנייה · פיקוח בנייה חדשה · פיקוח שיפוצים |
| supplies.webp | Generated 2026-12-13 | חומרי בניין · חומרי בניין · חומרי בניין וציוד · מלט ובטון |
| surveyor.webp | Generated 2026-12-13 | מדידה טופוגרפית · מדידה קדסטרית · מודדים |
| systems.webp | Generated 2026-12-13 | אחזקת מערכות · מערכות הבית |
| thermal.webp | Generated 2026-12-13 | יועץ תרמי/אנרגיה |
| tools.webp | Generated 2026-12-13 | כלי עבודה · כלי עבודה וציוד · כלי עבודה חשמליים · כלי עבודה ידניים |
| underfloor.webp | Generated 2026-12-13 | חימום תת־רצפתי |
| wallpaper.webp | Generated 2026-12-13 | טפטים · טפטים וחיפויי קיר |
| waste.webp | Generated 2026-12-13 | השכרת מכולות פסולת · פינוי פסולת/גזם |
| waterproofing.webp | Generated 2026-12-13 | איטום · איטום גגות/קירות · איטום ותיקוני רטיבות · חומרי איטום |
| windows.webp | Generated 2026-12-13 | דלתות וחלונות · חלונות PVC · חלונות אלומיניום · חלונות ואלומיניום |
| worktop.webp | Generated 2026-12-13 | משטחי עבודה/קוריאן |
