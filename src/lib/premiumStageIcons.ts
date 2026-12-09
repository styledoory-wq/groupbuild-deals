/**
 * Premium 3D stage/category icons — WebP first (mobile-tuned), PNG fallback via <picture> optional.
 * Mapped per stage_key and category id so reno/building stages never share unrelated art.
 */

const I3 = "/assets/icons-3d";
const MATCHED_ICONS: Record<string, string> = {
  "ac": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%239ce8c7%22%2F%3E%3Cstop%20offset%3D%22.32%22%20stop-color%3D%22%2332ae89%22%2F%3E%3Cstop%20offset%3D%22.68%22%20stop-color%3D%22%2308785d%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2300432c%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22light%22%3E%3Cstop%20stop-color%3D%22%23d1ffea%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2346b995%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cg%20transform%3D%22translate(0%202)%22%20fill%3D%22%2300432c%22%20stroke%3D%22%2300432c%22%20stroke-width%3D%224%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%20opacity%3D%22.65%22%3E%3Crect%20x%3D'8'%20y%3D'12'%20width%3D'48'%20height%3D'24'%20rx%3D'5'%2F%3E%3Cpath%20d%3D'M13%2028h38M20%2042l-3%2010m15-10v10m12-10%203%2010'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22url(%23g)%22%20stroke%3D%22%23075742%22%20stroke-width%3D%222.3%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Crect%20x%3D'8'%20y%3D'12'%20width%3D'48'%20height%3D'24'%20rx%3D'5'%2F%3E%3Cpath%20d%3D'M13%2028h38M20%2042l-3%2010m15-10v10m12-10%203%2010'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23b4f8dc%22%20opacity%3D%22.55%22%20stroke-width%3D%22.9%22%20transform%3D%22translate(-.6%20-.7)%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Crect%20x%3D'8'%20y%3D'12'%20width%3D'48'%20height%3D'24'%20rx%3D'5'%2F%3E%3Cpath%20d%3D'M13%2028h38M20%2042l-3%2010m15-10v10m12-10%203%2010'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E",
  "assembly": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%239ce8c7%22%2F%3E%3Cstop%20offset%3D%22.32%22%20stop-color%3D%22%2332ae89%22%2F%3E%3Cstop%20offset%3D%22.68%22%20stop-color%3D%22%2308785d%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2300432c%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22light%22%3E%3Cstop%20stop-color%3D%22%23d1ffea%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2346b995%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cg%20transform%3D%22translate(0%202)%22%20fill%3D%22%2300432c%22%20stroke%3D%22%2300432c%22%20stroke-width%3D%224%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%20opacity%3D%22.65%22%3E%3Cpath%20d%3D'M12%2048%2038%2022l-2-10%208-5%204%209%209%204-5%208-10-2-26%2027z'%2F%3E%3Cpath%20d%3D'm10%2012%209-5%208%208-5%205%2030%2030-6%206-30-30-5%205-8-8z'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22url(%23g)%22%20stroke%3D%22%23075742%22%20stroke-width%3D%222.3%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D'M12%2048%2038%2022l-2-10%208-5%204%209%209%204-5%208-10-2-26%2027z'%2F%3E%3Cpath%20d%3D'm10%2012%209-5%208%208-5%205%2030%2030-6%206-30-30-5%205-8-8z'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23b4f8dc%22%20opacity%3D%22.55%22%20stroke-width%3D%22.9%22%20transform%3D%22translate(-.6%20-.7)%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D'M12%2048%2038%2022l-2-10%208-5%204%209%209%204-5%208-10-2-26%2027z'%2F%3E%3Cpath%20d%3D'm10%2012%209-5%208%208-5%205%2030%2030-6%206-30-30-5%205-8-8z'%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E",
  "cctv": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%239ce8c7%22%2F%3E%3Cstop%20offset%3D%22.32%22%20stop-color%3D%22%2332ae89%22%2F%3E%3Cstop%20offset%3D%22.68%22%20stop-color%3D%22%2308785d%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2300432c%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22light%22%3E%3Cstop%20stop-color%3D%22%23d1ffea%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2346b995%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cg%20transform%3D%22translate(0%202)%22%20fill%3D%22%2300432c%22%20stroke%3D%22%2300432c%22%20stroke-width%3D%224%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%20opacity%3D%22.65%22%3E%3Cpath%20d%3D'M9%2016h35l9%207-7%2017H12z'%2F%3E%3Cpath%20d%3D'M32%2040v12h19v5H26V40z'%2F%3E%3Ccircle%20cx%3D'43'%20cy%3D'28'%20r%3D'5'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22url(%23g)%22%20stroke%3D%22%23075742%22%20stroke-width%3D%222.3%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D'M9%2016h35l9%207-7%2017H12z'%2F%3E%3Cpath%20d%3D'M32%2040v12h19v5H26V40z'%2F%3E%3Ccircle%20cx%3D'43'%20cy%3D'28'%20r%3D'5'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23b4f8dc%22%20opacity%3D%22.55%22%20stroke-width%3D%22.9%22%20transform%3D%22translate(-.6%20-.7)%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D'M9%2016h35l9%207-7%2017H12z'%2F%3E%3Cpath%20d%3D'M32%2040v12h19v5H26V40z'%2F%3E%3Ccircle%20cx%3D'43'%20cy%3D'28'%20r%3D'5'%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E",
  "demo": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%239ce8c7%22%2F%3E%3Cstop%20offset%3D%22.32%22%20stop-color%3D%22%2332ae89%22%2F%3E%3Cstop%20offset%3D%22.68%22%20stop-color%3D%22%2308785d%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2300432c%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22light%22%3E%3Cstop%20stop-color%3D%22%23d1ffea%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2346b995%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cg%20transform%3D%22translate(0%202)%22%20fill%3D%22%2300432c%22%20stroke%3D%22%2300432c%22%20stroke-width%3D%224%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%20opacity%3D%22.65%22%3E%3Cpath%20d%3D'm11%2049%2027-27%207%207-27%2027z'%2F%3E%3Cpath%20d%3D'm25%2013%2010-9%2025%2022-10%2011z'%2F%3E%3Cpath%20d%3D'M4%2055h9m19%202h8m9-9%208%205'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22url(%23g)%22%20stroke%3D%22%23075742%22%20stroke-width%3D%222.3%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D'm11%2049%2027-27%207%207-27%2027z'%2F%3E%3Cpath%20d%3D'm25%2013%2010-9%2025%2022-10%2011z'%2F%3E%3Cpath%20d%3D'M4%2055h9m19%202h8m9-9%208%205'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23b4f8dc%22%20opacity%3D%22.55%22%20stroke-width%3D%22.9%22%20transform%3D%22translate(-.6%20-.7)%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D'm11%2049%2027-27%207%207-27%2027z'%2F%3E%3Cpath%20d%3D'm25%2013%2010-9%2025%2022-10%2011z'%2F%3E%3Cpath%20d%3D'M4%2055h9m19%202h8m9-9%208%205'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E",
  "design-plan": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%239ce8c7%22%2F%3E%3Cstop%20offset%3D%22.32%22%20stop-color%3D%22%2332ae89%22%2F%3E%3Cstop%20offset%3D%22.68%22%20stop-color%3D%22%2308785d%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2300432c%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22light%22%3E%3Cstop%20stop-color%3D%22%23d1ffea%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2346b995%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cg%20transform%3D%22translate(0%202)%22%20fill%3D%22%2300432c%22%20stroke%3D%22%2300432c%22%20stroke-width%3D%224%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%20opacity%3D%22.65%22%3E%3Cpath%20d%3D'M10%208h44v48H10z'%2F%3E%3Cpath%20d%3D'M18%2017h28v13H31v18H18zM31%2030h15v18'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22url(%23g)%22%20stroke%3D%22%23075742%22%20stroke-width%3D%222.3%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D'M10%208h44v48H10z'%2F%3E%3Cpath%20d%3D'M18%2017h28v13H31v18H18zM31%2030h15v18'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23b4f8dc%22%20opacity%3D%22.55%22%20stroke-width%3D%22.9%22%20transform%3D%22translate(-.6%20-.7)%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D'M10%208h44v48H10z'%2F%3E%3Cpath%20d%3D'M18%2017h28v13H31v18H18zM31%2030h15v18'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E",
  "electric": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%239ce8c7%22%2F%3E%3Cstop%20offset%3D%22.32%22%20stop-color%3D%22%2332ae89%22%2F%3E%3Cstop%20offset%3D%22.68%22%20stop-color%3D%22%2308785d%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2300432c%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22light%22%3E%3Cstop%20stop-color%3D%22%23d1ffea%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2346b995%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cg%20transform%3D%22translate(0%202)%22%20fill%3D%22%2300432c%22%20stroke%3D%22%2300432c%22%20stroke-width%3D%224%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%20opacity%3D%22.65%22%3E%3Crect%20x%3D'9'%20y%3D'8'%20width%3D'46'%20height%3D'48'%20rx%3D'10'%2F%3E%3Cpath%20d%3D'm36%2014-15%2023h11l-4%2014%2017-25H33z'%20fill%3D'url(%23light)'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22url(%23g)%22%20stroke%3D%22%23075742%22%20stroke-width%3D%222.3%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Crect%20x%3D'9'%20y%3D'8'%20width%3D'46'%20height%3D'48'%20rx%3D'10'%2F%3E%3Cpath%20d%3D'm36%2014-15%2023h11l-4%2014%2017-25H33z'%20fill%3D'url(%23light)'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23b4f8dc%22%20opacity%3D%22.55%22%20stroke-width%3D%22.9%22%20transform%3D%22translate(-.6%20-.7)%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Crect%20x%3D'9'%20y%3D'8'%20width%3D'46'%20height%3D'48'%20rx%3D'10'%2F%3E%3Cpath%20d%3D'm36%2014-15%2023h11l-4%2014%2017-25H33z'%20fill%3D'url(%23light)'%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E",
  "elevator": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%239ce8c7%22%2F%3E%3Cstop%20offset%3D%22.32%22%20stop-color%3D%22%2332ae89%22%2F%3E%3Cstop%20offset%3D%22.68%22%20stop-color%3D%22%2308785d%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2300432c%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22light%22%3E%3Cstop%20stop-color%3D%22%23d1ffea%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2346b995%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cg%20transform%3D%22translate(0%202)%22%20fill%3D%22%2300432c%22%20stroke%3D%22%2300432c%22%20stroke-width%3D%224%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%20opacity%3D%22.65%22%3E%3Crect%20x%3D'9'%20y%3D'8'%20width%3D'46'%20height%3D'48'%20rx%3D'4'%2F%3E%3Cpath%20d%3D'M17%2020h30v36H17z'%2F%3E%3Cpath%20d%3D'M32%2020v36M26%2014l6-5%206%205'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22url(%23g)%22%20stroke%3D%22%23075742%22%20stroke-width%3D%222.3%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Crect%20x%3D'9'%20y%3D'8'%20width%3D'46'%20height%3D'48'%20rx%3D'4'%2F%3E%3Cpath%20d%3D'M17%2020h30v36H17z'%2F%3E%3Cpath%20d%3D'M32%2020v36M26%2014l6-5%206%205'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23b4f8dc%22%20opacity%3D%22.55%22%20stroke-width%3D%22.9%22%20transform%3D%22translate(-.6%20-.7)%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Crect%20x%3D'9'%20y%3D'8'%20width%3D'46'%20height%3D'48'%20rx%3D'4'%2F%3E%3Cpath%20d%3D'M17%2020h30v36H17z'%2F%3E%3Cpath%20d%3D'M32%2020v36M26%2014l6-5%206%205'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E",
  "entrance": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%239ce8c7%22%2F%3E%3Cstop%20offset%3D%22.32%22%20stop-color%3D%22%2332ae89%22%2F%3E%3Cstop%20offset%3D%22.68%22%20stop-color%3D%22%2308785d%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2300432c%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22light%22%3E%3Cstop%20stop-color%3D%22%23d1ffea%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2346b995%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cg%20transform%3D%22translate(0%202)%22%20fill%3D%22%2300432c%22%20stroke%3D%22%2300432c%22%20stroke-width%3D%224%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%20opacity%3D%22.65%22%3E%3Cpath%20d%3D'M12%2056V8h40v48M19%2056V15l25%205v36z'%2F%3E%3Ccircle%20cx%3D'37'%20cy%3D'36'%20r%3D'2'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22url(%23g)%22%20stroke%3D%22%23075742%22%20stroke-width%3D%222.3%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D'M12%2056V8h40v48M19%2056V15l25%205v36z'%2F%3E%3Ccircle%20cx%3D'37'%20cy%3D'36'%20r%3D'2'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23b4f8dc%22%20opacity%3D%22.55%22%20stroke-width%3D%22.9%22%20transform%3D%22translate(-.6%20-.7)%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D'M12%2056V8h40v48M19%2056V15l25%205v36z'%2F%3E%3Ccircle%20cx%3D'37'%20cy%3D'36'%20r%3D'2'%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E",
  "flooring": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%239ce8c7%22%2F%3E%3Cstop%20offset%3D%22.32%22%20stop-color%3D%22%2332ae89%22%2F%3E%3Cstop%20offset%3D%22.68%22%20stop-color%3D%22%2308785d%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2300432c%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22light%22%3E%3Cstop%20stop-color%3D%22%23d1ffea%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2346b995%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cg%20transform%3D%22translate(0%202)%22%20fill%3D%22%2300432c%22%20stroke%3D%22%2300432c%22%20stroke-width%3D%224%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%20opacity%3D%22.65%22%3E%3Cpath%20d%3D'm5%2029%2026-16%2028%2016-28%2017z'%2F%3E%3Cpath%20d%3D'm5%2029v9l26%2017%2028-17v-9M18%2021l28%2017M18%2038l27-17'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22url(%23g)%22%20stroke%3D%22%23075742%22%20stroke-width%3D%222.3%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D'm5%2029%2026-16%2028%2016-28%2017z'%2F%3E%3Cpath%20d%3D'm5%2029v9l26%2017%2028-17v-9M18%2021l28%2017M18%2038l27-17'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23b4f8dc%22%20opacity%3D%22.55%22%20stroke-width%3D%22.9%22%20transform%3D%22translate(-.6%20-.7)%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D'm5%2029%2026-16%2028%2016-28%2017z'%2F%3E%3Cpath%20d%3D'm5%2029v9l26%2017%2028-17v-9M18%2021l28%2017M18%2038l27-17'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E",
  "kitchen-bath": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%239ce8c7%22%2F%3E%3Cstop%20offset%3D%22.32%22%20stop-color%3D%22%2332ae89%22%2F%3E%3Cstop%20offset%3D%22.68%22%20stop-color%3D%22%2308785d%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2300432c%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22light%22%3E%3Cstop%20stop-color%3D%22%23d1ffea%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2346b995%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cg%20transform%3D%22translate(0%202)%22%20fill%3D%22%2300432c%22%20stroke%3D%22%2300432c%22%20stroke-width%3D%224%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%20opacity%3D%22.65%22%3E%3Crect%20x%3D'9'%20y%3D'29'%20width%3D'46'%20height%3D'25'%20rx%3D'3'%2F%3E%3Cpath%20d%3D'M6%2027h52v8H6zM32%2029v-13q0-9%209-9t9%209v3'%20%2F%3E%3Cpath%20d%3D'M32%2037v15M18%2042h6m16%200h6'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22url(%23g)%22%20stroke%3D%22%23075742%22%20stroke-width%3D%222.3%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Crect%20x%3D'9'%20y%3D'29'%20width%3D'46'%20height%3D'25'%20rx%3D'3'%2F%3E%3Cpath%20d%3D'M6%2027h52v8H6zM32%2029v-13q0-9%209-9t9%209v3'%20%2F%3E%3Cpath%20d%3D'M32%2037v15M18%2042h6m16%200h6'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23b4f8dc%22%20opacity%3D%22.55%22%20stroke-width%3D%22.9%22%20transform%3D%22translate(-.6%20-.7)%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Crect%20x%3D'9'%20y%3D'29'%20width%3D'46'%20height%3D'25'%20rx%3D'3'%2F%3E%3Cpath%20d%3D'M6%2027h52v8H6zM32%2029v-13q0-9%209-9t9%209v3'%20%2F%3E%3Cpath%20d%3D'M32%2037v15M18%2042h6m16%200h6'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E",
  "paint": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%239ce8c7%22%2F%3E%3Cstop%20offset%3D%22.32%22%20stop-color%3D%22%2332ae89%22%2F%3E%3Cstop%20offset%3D%22.68%22%20stop-color%3D%22%2308785d%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2300432c%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22light%22%3E%3Cstop%20stop-color%3D%22%23d1ffea%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2346b995%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cg%20transform%3D%22translate(0%202)%22%20fill%3D%22%2300432c%22%20stroke%3D%22%2300432c%22%20stroke-width%3D%224%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%20opacity%3D%22.65%22%3E%3Crect%20x%3D'7'%20y%3D'8'%20width%3D'39'%20height%3D'17'%20rx%3D'5'%2F%3E%3Cpath%20d%3D'M46%2016h8v17H32v8'%20fill%3D'none'%2F%3E%3Crect%20x%3D'27'%20y%3D'40'%20width%3D'10'%20height%3D'18'%20rx%3D'3'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22url(%23g)%22%20stroke%3D%22%23075742%22%20stroke-width%3D%222.3%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Crect%20x%3D'7'%20y%3D'8'%20width%3D'39'%20height%3D'17'%20rx%3D'5'%2F%3E%3Cpath%20d%3D'M46%2016h8v17H32v8'%20fill%3D'none'%2F%3E%3Crect%20x%3D'27'%20y%3D'40'%20width%3D'10'%20height%3D'18'%20rx%3D'3'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23b4f8dc%22%20opacity%3D%22.55%22%20stroke-width%3D%22.9%22%20transform%3D%22translate(-.6%20-.7)%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Crect%20x%3D'7'%20y%3D'8'%20width%3D'39'%20height%3D'17'%20rx%3D'5'%2F%3E%3Cpath%20d%3D'M46%2016h8v17H32v8'%20fill%3D'none'%2F%3E%3Crect%20x%3D'27'%20y%3D'40'%20width%3D'10'%20height%3D'18'%20rx%3D'3'%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E",
  "plumbing": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%239ce8c7%22%2F%3E%3Cstop%20offset%3D%22.32%22%20stop-color%3D%22%2332ae89%22%2F%3E%3Cstop%20offset%3D%22.68%22%20stop-color%3D%22%2308785d%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2300432c%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22light%22%3E%3Cstop%20stop-color%3D%22%23d1ffea%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2346b995%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cg%20transform%3D%22translate(0%202)%22%20fill%3D%22%2300432c%22%20stroke%3D%22%2300432c%22%20stroke-width%3D%224%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%20opacity%3D%22.65%22%3E%3Cpath%20d%3D'M9%209h13v21h19V9h13v24q0%2010-10%2010H22v12H9V31h13'%20%2F%3E%3Cpath%20d%3D'M5%209h21M37%209h21M5%2055h21'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22url(%23g)%22%20stroke%3D%22%23075742%22%20stroke-width%3D%222.3%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D'M9%209h13v21h19V9h13v24q0%2010-10%2010H22v12H9V31h13'%20%2F%3E%3Cpath%20d%3D'M5%209h21M37%209h21M5%2055h21'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23b4f8dc%22%20opacity%3D%22.55%22%20stroke-width%3D%22.9%22%20transform%3D%22translate(-.6%20-.7)%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D'M9%209h13v21h19V9h13v24q0%2010-10%2010H22v12H9V31h13'%20%2F%3E%3Cpath%20d%3D'M5%209h21M37%209h21M5%2055h21'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E",
  "solar": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%239ce8c7%22%2F%3E%3Cstop%20offset%3D%22.32%22%20stop-color%3D%22%2332ae89%22%2F%3E%3Cstop%20offset%3D%22.68%22%20stop-color%3D%22%2308785d%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2300432c%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22light%22%3E%3Cstop%20stop-color%3D%22%23d1ffea%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2346b995%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cg%20transform%3D%22translate(0%202)%22%20fill%3D%22%2300432c%22%20stroke%3D%22%2300432c%22%20stroke-width%3D%224%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%20opacity%3D%22.65%22%3E%3Cpath%20d%3D'M11%2024h39l9%2029H3z'%2F%3E%3Cpath%20d%3D'M24%2024%2021%2053m15-29%204%2029M8%2038h46'%20fill%3D'none'%2F%3E%3Ccircle%20cx%3D'44'%20cy%3D'10'%20r%3D'6'%2F%3E%3Cpath%20d%3D'M44%201v2m10%201-3%203m7%206h-4'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22url(%23g)%22%20stroke%3D%22%23075742%22%20stroke-width%3D%222.3%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D'M11%2024h39l9%2029H3z'%2F%3E%3Cpath%20d%3D'M24%2024%2021%2053m15-29%204%2029M8%2038h46'%20fill%3D'none'%2F%3E%3Ccircle%20cx%3D'44'%20cy%3D'10'%20r%3D'6'%2F%3E%3Cpath%20d%3D'M44%201v2m10%201-3%203m7%206h-4'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23b4f8dc%22%20opacity%3D%22.55%22%20stroke-width%3D%22.9%22%20transform%3D%22translate(-.6%20-.7)%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D'M11%2024h39l9%2029H3z'%2F%3E%3Cpath%20d%3D'M24%2024%2021%2053m15-29%204%2029M8%2038h46'%20fill%3D'none'%2F%3E%3Ccircle%20cx%3D'44'%20cy%3D'10'%20r%3D'6'%2F%3E%3Cpath%20d%3D'M44%201v2m10%201-3%203m7%206h-4'%20fill%3D'none'%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E",
};

/** Prefer WebP; browsers without support still get PNG if used via picture — cards use webp paths. */
export const STAGE_3D_ICON: Record<string, string> = {
  /* —— בנייה חדשה —— */
  "pre-plan": `${I3}/idea-3d.webp`,
  planning: `${I3}/planning-3d.webp`,
  "site-prep": `${I3}/preparation-3d.webp`,
  foundation: `${I3}/construction-3d.webp`,
  envelope: `${I3}/insulation-3d.webp`,
  systems: `${I3}/systems-3d.webp`,
  finishes: `${I3}/interior-3d.webp`,
  outdoor: `${I3}/landscape-3d.webp`,
  handover: `${I3}/handover-3d.webp`,
  turnkey: `${I3}/turnkey-3d.webp`,

  /* —— שיפוץ (מזהים ייעודיים) —— */
  "reno-design": MATCHED_ICONS["design-plan"],
  "reno-demo": MATCHED_ICONS["demo"],
  "kitchen-bath": MATCHED_ICONS["kitchen-bath"],
  electric: MATCHED_ICONS["electric"],
  plumbing: MATCHED_ICONS["plumbing"],
  ac: MATCHED_ICONS["ac"],
  "paint-gypsum": MATCHED_ICONS["paint"],
  flooring: MATCHED_ICONS["flooring"],
  "reno-finishes": MATCHED_ICONS["assembly"],
  "doors-windows": MATCHED_ICONS["flooring"],

  /* —— בניין משותף —— */
  management: `${I3}/handover-3d.webp`,
  cleaning: MATCHED_ICONS["assembly"],
  garden: `${I3}/landscape-3d.webp`,
  elevators: MATCHED_ICONS["elevator"],
  "shared-electric": MATCHED_ICONS["electric"],
  cctv: MATCHED_ICONS["cctv"],
  entrance: MATCHED_ICONS["entrance"],
  facade: `${I3}/insulation-3d.webp`,
  solar: MATCHED_ICONS["solar"],
  extras: `${I3}/idea-3d.webp`,

  /* —— אחזקה / חוץ —— */
  routine: MATCHED_ICONS["assembly"],
  "systems-fix": `${I3}/systems-3d.webp`,
  "building-work": `${I3}/construction-3d.webp`,
  design: MATCHED_ICONS["design-plan"],
  build: `${I3}/construction-3d.webp`,
  plants: `${I3}/landscape-3d.webp`,
  water: MATCHED_ICONS["plumbing"],
};

/** Category id → dedicated 3D icon (inner pages / search hits) */
export const CATEGORY_3D_ICON: Record<string, string> = {
  "sc-arch": MATCHED_ICONS["design-plan"],
  "sc-interior": `${I3}/interior-3d.webp`,
  "sc-engineers": `${I3}/planning-3d.webp`,
  "sc-consultants": `${I3}/planning-3d.webp`,
  "sc-surveyors": MATCHED_ICONS["design-plan"],
  "sc-permits": `${I3}/planning-3d.webp`,
  "sc-supervision": `${I3}/handover-3d.webp`,
  "sc-kitchen": MATCHED_ICONS["kitchen-bath"],
  "sc-bath": MATCHED_ICONS["kitchen-bath"],
  "sc-plumb": MATCHED_ICONS["plumbing"],
  "sc-gas": MATCHED_ICONS["plumbing"],
  "sc-elec": MATCHED_ICONS["electric"],
  "sc-lighting": MATCHED_ICONS["electric"],
  "sc-climate": MATCHED_ICONS["ac"],
  "sc-smart": MATCHED_ICONS["electric"],
  "sc-networks": MATCHED_ICONS["electric"],
  "sc-solar": MATCHED_ICONS["solar"],
  "sc-floor": MATCHED_ICONS["flooring"],
  "sc-parquet": MATCHED_ICONS["flooring"],
  "sc-doors": MATCHED_ICONS["entrance"],
  "sc-windows": MATCHED_ICONS["entrance"],
  "sc-aluminum": MATCHED_ICONS["entrance"],
  "sc-paint": MATCHED_ICONS["paint"],
  "sc-gypsum": MATCHED_ICONS["paint"],
  "sc-cladding": `${I3}/insulation-3d.webp`,
  "sc-closets": MATCHED_ICONS["assembly"],
  "sc-carpentry": MATCHED_ICONS["assembly"],
  "sc-garden": `${I3}/landscape-3d.webp`,
  "sc-irrigation": `${I3}/landscape-3d.webp`,
  "sc-hardscape": `${I3}/landscape-3d.webp`,
  "sc-outdoor-kitchen": MATCHED_ICONS["kitchen-bath"],
  "sc-pools": MATCHED_ICONS["plumbing"],
  "sc-fences": `${I3}/insulation-3d.webp`,
  "sc-cleaning": MATCHED_ICONS["assembly"],
  "sc-post-cleaning": MATCHED_ICONS["assembly"],
  "sc-security": MATCHED_ICONS["cctv"],
  "sc-fire": MATCHED_ICONS["cctv"],
  "sc-skeleton": `${I3}/construction-3d.webp`,
  "sc-envelope": `${I3}/insulation-3d.webp`,
  "sc-waterproof": `${I3}/insulation-3d.webp`,
  "sc-roofing": `${I3}/insulation-3d.webp`,
  "sc-contractors": `${I3}/construction-3d.webp`,
  "sc-earthworks": `${I3}/preparation-3d.webp`,
  "sc-drilling": MATCHED_ICONS["demo"],
  "sc-heavy": MATCHED_ICONS["demo"],
  "sc-inspection": `${I3}/handover-3d.webp`,
  "sc-form-4": `${I3}/handover-3d.webp`,
  "sc-services": MATCHED_ICONS["assembly"],
  "sc-supplies": MATCHED_ICONS["assembly"],
  "sc-tools": MATCHED_ICONS["assembly"],
  "d-planning": MATCHED_ICONS["design-plan"],
  "d-construction": `${I3}/construction-3d.webp`,
  "d-systems": `${I3}/systems-3d.webp`,
  "d-finishes": `${I3}/interior-3d.webp`,
  "d-outdoor": `${I3}/landscape-3d.webp`,
  "d-furniture": MATCHED_ICONS["assembly"],
  "d-maintenance": MATCHED_ICONS["assembly"],
  "d-materials": `${I3}/construction-3d.webp`,
};

const KEYWORD_3D: Array<{ match: RegExp; src: string }> = [
  { match: /דלת|חלון|אלומינ|תריס|כניס/i, src: MATCHED_ICONS["entrance"] },
  { match: /פרקט|ריצוף|קרמיק|פורצלן|אריח/i, src: MATCHED_ICONS["flooring"] },
  { match: /מטבח|אמבט|סניטר|מקלחת|כיור/i, src: MATCHED_ICONS["kitchen-bath"] },
  { match: /חשמל|תאורה|בית חכם|שקע|תקשורת/i, src: MATCHED_ICONS["electric"] },
  { match: /אינסטל|צנרת|גז|ברז|מים|ביוב/i, src: MATCHED_ICONS["plumbing"] },
  { match: /מיזוג|מזגן|אוורור/i, src: MATCHED_ICONS["ac"] },
  { match: /צבע|טיח|גבס|רולר/i, src: MATCHED_ICONS["paint"] },
  { match: /הריס|פירוק|הכנה|הריסה/i, src: MATCHED_ICONS["demo"] },
  { match: /גינ|חוץ|השקי|פרגול/i, src: `${I3}/landscape-3d.webp` },
  { match: /מצלמ|אבטח|אזעק/i, src: MATCHED_ICONS["cctv"] },
  { match: /סולאר|אנרגי/i, src: MATCHED_ICONS["solar"] },
  { match: /מעלית/i, src: MATCHED_ICONS["elevator"] },
  { match: /נגר|ארון|ריהוט|הרכבה|גמר/i, src: MATCHED_ICONS["assembly"] },
  { match: /שלד|בני|קבלן|בטון/i, src: `${I3}/construction-3d.webp` },
  { match: /תכנון|אדריכל|מהנדס|היתר|עיצוב|תוכנית/i, src: MATCHED_ICONS["design-plan"] },
  { match: /איטום|מעטפת|רטיבות/i, src: `${I3}/insulation-3d.webp` },
  { match: /מסירה|אכלוס|מפתח/i, src: `${I3}/handover-3d.webp` },
  { match: /ניק|אחזק/i, src: MATCHED_ICONS["assembly"] },
];

export const PROJECT_BADGE_SVG = {
  new: "/assets/icons-ui/badge-home.svg",
  reno: "/assets/icons-ui/badge-renovation.svg",
  building: "/assets/icons-ui/badge-building.svg",
} as const;

export function premiumStageImage(stageKey: string): string | null {
  return STAGE_3D_ICON[stageKey] ?? null;
}

/** Resolve 3D icon for a category id and/or Hebrew label. */
export function premiumCategoryImage(categoryId?: string | null, label?: string | null): string | null {
  const id = (categoryId ?? "").trim();
  if (id && CATEGORY_3D_ICON[id]) return CATEGORY_3D_ICON[id];
  if (id && STAGE_3D_ICON[id]) return STAGE_3D_ICON[id];

  if (id) {
    const tokens = id.toLowerCase().split(/[-_./]/);
    if (tokens.some((t) => ["door", "doors", "win", "window", "windows", "aluminum", "entrance"].includes(t)))
      return MATCHED_ICONS["entrance"];
    if (tokens.some((t) => ["floor", "parquet", "tile"].includes(t))) return MATCHED_ICONS["flooring"];
    if (tokens.some((t) => ["kitchen", "kit", "bath"].includes(t))) return MATCHED_ICONS["kitchen-bath"];
    if (tokens.some((t) => ["plumb", "gas", "water"].includes(t))) return MATCHED_ICONS["plumbing"];
    if (tokens.some((t) => ["elec", "electric", "light", "smart", "network"].includes(t))) return MATCHED_ICONS["electric"];
    if (tokens.some((t) => ["climate", "ac"].includes(t))) return MATCHED_ICONS["ac"];
    if (tokens.some((t) => ["paint", "gypsum", "clad"].includes(t))) return MATCHED_ICONS["paint"];
    if (tokens.some((t) => ["demo", "drill", "heavy", "earth"].includes(t))) return MATCHED_ICONS["demo"];
    if (tokens.some((t) => ["garden", "outdoor", "hardscape", "plant"].includes(t))) return `${I3}/landscape-3d.webp`;
    if (tokens.some((t) => ["sec", "security", "fire", "cctv"].includes(t))) return MATCHED_ICONS["cctv"];
    if (tokens.some((t) => ["solar"].includes(t))) return MATCHED_ICONS["solar"];
    if (tokens.some((t) => ["elev"].includes(t))) return MATCHED_ICONS["elevator"];
    if (tokens.some((t) => ["closet", "carp", "fur", "assembl"].includes(t))) return MATCHED_ICONS["assembly"];
    if (tokens.some((t) => ["skel", "construct", "cont"].includes(t))) return `${I3}/construction-3d.webp`;
    if (tokens.some((t) => ["arch", "plan", "eng", "design"].includes(t))) return MATCHED_ICONS["design-plan"];
    if (tokens.some((t) => ["clean", "mnt"].includes(t))) return MATCHED_ICONS["assembly"];
  }

  const text = (label ?? "").trim();
  if (text) {
    for (const rule of KEYWORD_3D) {
      if (rule.match.test(text)) return rule.src;
    }
  }
  return null;
}
