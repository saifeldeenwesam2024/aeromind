// Builds AeroMind-Presentation.pptx.  Dev tool only: npm i pptxgenjs jszip, then: node build.js
const P = require("pptxgenjs"), fs = require("fs"), path = require("path"), JSZip = require("jszip");
const R = path.join(__dirname, "..", ".."), SH = path.join(R, "presentation/screenshots/"), OUT = path.join(R, "presentation/AeroMind-Presentation.pptx");
global.window = {}; require(R + "/data/engines.js"); require(R + "/data/model.js"); require(R + "/data/metrics.js");
const K = JSON.parse(fs.readFileSync(R + "/ml/reports/risk.json", "utf8")), pc = (v) => Math.round(v * 100) + "%";
const M = window.AEROMIND_METRICS, T = M.test, F = window.AEROMIND_MODEL.features;
const s4 = window.AEROMIND_ENGINES.find((e) => e.id === 20).x.map((r) => r[F.indexOf("s4")]);
const mae = T.mae_capped.toFixed(1), [[tn, fp], [fn, tp]] = T.alert.confusion;
const FONT = "Arial", p = new P(); p.layout = "LAYOUT_WIDE"; p.title = "AeroMind"; p.author = "سيف الدين وسام السيد"; p.rtlMode = true; p.theme = { headFontFace: FONT, bodyFontFace: FONT };
const C = p.SchemeColor, colors = { dk1: "14243D", lt1: "FFFFFF", dk2: "0B1B33", lt2: "F1F5FA", accent1: "1668C7", accent2: "C2600A", accent3: "5CD0EA", accent4: "1E7D4B", accent5: "D5DEE9", accent6: "5A6B82", hlink: "1668C7", folHlink: "5A6B82" };
const rt = { rtlMode: true, align: "right", margin: 0, isTextBox: true, lang: "ar-EG" };
const layout = (title, bg, tc, nc) => p.defineSlideMaster({ title, background: { color: bg }, objects: [
  { placeholder: { options: { name: "title", type: "title", x: 0.7, y: 0.5, w: 11.93, h: 0.95, fontSize: 34, bold: true, color: tc, align: "right", valign: "middle", margin: 0, rtlMode: true }, text: "" } },
  { text: { text: "AeroMind", options: { x: 0.7, y: 7.0, w: 2, h: 0.3, fontSize: 11, color: nc, margin: 0, align: "left" } } }], slideNumber: { x: 12.03, y: 7.0, w: 0.6, h: 0.3, fontSize: 11, color: nc, align: "right" } });
layout("LIGHT", C.background1, C.text2, C.accent6); layout("DARK", C.text2, C.background1, C.accent5);
const front = (title, y, h, fs, art = []) => p.defineSlideMaster({ title, background: { color: C.text2 }, objects: [...art, { placeholder: { options: { name: "title", type: "title", x: 0.7, y, w: 11.93, h, fontSize: fs, bold: true, color: C.background1, align: "right", valign: "middle", margin: 0, rtlMode: true }, text: "" } }] });
front("COVER", 1.9, 1.3, 66, [{ image: { path: SH + "cover.jpg", x: 0, y: 0, w: 13.333, h: 7.5 } }, { rect: { x: 0, y: 0, w: 13.333, h: 7.5, fill: { color: C.text2, transparency: 42 } } }]); front("CLOSING", 0.9, 1.1, 46);
let n = 0;
const slide = (master, title, notes) => { n++; const s = p.addSlide({ masterName: master }); if (title) s.addText(title, { placeholder: "title", rtlMode: true, align: "right", lang: "ar-EG" }); s.addNotes(notes); return s; };
const tx = (s, t, x, y, w, h, o = {}) => s.addText(t, { x, y, w, h, fontSize: 18, color: C.text1, valign: "top", ...rt, ...o });
const box = (s, x, y, w, h, fill = C.background2, o = {}) => s.addShape(p.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.1, fill: { color: fill }, line: { color: fill }, ...o });
const img = (s, f, x, y, w, h, alt) => s.addImage({ path: SH + f, x, y, w, h, altText: alt });
const chip = (s, t, x, y, w, col) => s.addText(t, { shape: p.shapes.ROUNDED_RECTANGLE, rectRadius: 0.18, x, y, w, h: 0.38, fontSize: 13, bold: true, color: C.background1, fill: { color: col }, align: "center", valign: "middle", margin: 0, rtlMode: true, lang: "ar-EG" });
const num = (s, i, x, y, col = C.accent1) => s.addText(String(i), { shape: p.shapes.OVAL, x, y, w: 0.56, h: 0.56, fontSize: 18, bold: true, color: C.background1, fill: { color: col }, align: "center", valign: "middle", margin: 0 });
let s;

s = slide("COVER", "AeroMind", `السلام عليكم. أنا سيف الدين وسام السيد، وهذا مشروعي AeroMind.
هو مساعد لمهندس صيانة الطائرات: يقرأ قياسات المحرك، ويتوقع خطر العطل قبل حدوثه، ويشرح السبب.
كل رقم سترونه في العرض ناتج عن تجربة يمكن إعادتها أمامكم.
[ملاحظة: هذه لقطة حقيقية من تجربة VR في المشروع.]`);
tx(s, "يتوقع خطر عطل محرك الطائرة قبل حدوثه، ويساعد المهندس على أفضل قرار", 5.2, 3.3, 7.43, 1.3, { fontSize: 26, color: C.background1 });
tx(s, "سيف الدين وسام السيد\nجائزة الدولة للمبدع الصغير 2027، فرع التطبيقات والمواقع الإلكترونية", 5.2, 5.2, 7.43, 0.9, { fontSize: 17, color: C.accent3 });

s = slide("LIGHT", "قبل أن يتعطل المحرك، تتغير قراءاته ببطء", `هذا الخط هو حرارة خرج التوربين في محرك واحد، من أول تشغيله حتى آخر تسجيل.
في معظم حياة المحرك يكون الارتفاع بطيئًا وصعب الملاحظة. ثم يتسارع في آخر 40 دورة تقريبًا.
الفرق كله حوالي 24 درجة فوق 1400، أي أقل من 2%. من الصعب أن تلاحظه العين وسط الأرقام.
الدورة تشبه رحلة واحدة: إقلاع ثم هبوط.
المصدر: محرك الاختبار رقم 20 من بيانات محاكاة ناسا C-MAPSS. ليس محركًا على طائرة حقيقية.`);
s.addChart(p.charts.LINE, [{ name: "حرارة خرج التوربين", labels: s4.map((_, i) => String(i + 1)), values: s4 }], { x: 0.6, y: 1.65, w: 7.9, h: 4.9, chartColors: ["1668C7"], lineSize: 2.5, lineDataSymbol: "none", valAxisMinVal: 1390, valAxisMaxVal: 1430, valAxisMajorUnit: 10, catAxisLabelFrequency: 30, catAxisLabelFontSize: 12, valAxisLabelFontSize: 12, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", catAxisLabelColor: C.accent6, valAxisLabelColor: C.accent6, valGridLine: { color: colors.accent5, size: 0.75 }, catGridLine: { style: "none" }, showLegend: false, showTitle: true, title: "حرارة خرج التوربين مع دورات التشغيل، بدرجة رانكن", titleFontSize: 14, titleFontFace: "+mn-lt", titleColor: C.accent6, altText: "منحنى حرارة محرك واحد يرتفع قرب نهاية التسجيل" });
tx(s, "أقل من 2%", 8.9, 2.0, 3.73, 0.9, { fontSize: 40, bold: true, color: C.accent2 });
tx(s, "هذا كل التغير في الحرارة خلال 184 دورة تشغيل.", 8.9, 2.95, 3.73, 0.9, { fontSize: 20 });
tx(s, "المشكلة: القراءات كثيرة، والتغير صغير وموزع على عدة حساسات. لذلك يسهل أن تتأخر ملاحظته.", 8.9, 4.2, 3.73, 1.8, { fontSize: 20 });
tx(s, "المصدر: محرك الاختبار 20، بيانات محاكاة NASA C-MAPSS", 0.6, 6.6, 7.9, 0.3, { fontSize: 11, color: C.accent6 });

s = slide("LIGHT", "التوقيت الخاطئ له ثمن في الاتجاهين", `الطائرات تُفحص في مواعيد ثابتة، وهذا نظام آمن ومجرب، ونحن لا نستبدله.
لكن المحركات لا تتآكل كلها بنفس السرعة. إذا تأخرنا، تتوقف الطائرة ويتأخر الناس. وإذا بكّرنا جدًا، نرمي قطعة ما زالت صالحة.
مثال السيارة: لو عرفت أن جزءًا بدأ يضعف، تذهب إلى الورشة في وقت يناسبك بدل أن تقف في الطريق.
الفرق: الطائرة عليها رقابة أشد بكثير من السيارة. التشبيه للفكرة فقط.
لا نعرض أرقام خسائر لأننا لم نقسها.`);
[["قرار متأخر", ["طائرة متوقفة", "رحلات مؤجلة", "إصلاح مستعجل"], 6.87, C.accent2], ["قرار مبكر جدًا", ["قطعة صالحة تُستبدل", "خامات ضائعة", "وقت عمل بلا حاجة"], 0.7, C.accent1]].forEach(([h, l, x, c]) => { box(s, x, 1.75, 5.76, 2.95); tx(s, h, x + 0.4, 2.0, 4.96, 0.6, { fontSize: 28, bold: true, color: c }); tx(s, l.map((t, i) => ({ text: t, options: { bullet: true, rtlMode: true, align: "right", breakLine: i < 2, paraSpaceAfter: 6 } })), x + 0.4, 2.8, 4.96, 1.6, { fontSize: 20 }); });
box(s, 0.7, 5.0, 11.93, 1.55, C.text2);
tx(s, [{ text: "مثل السيارة: ", options: { bold: true, color: C.accent3 } }, { text: "إذا عرفت أن جزءًا بدأ يضعف، تصلحه في وقت يناسبك قبل أن تقف في الطريق. صيانة الطائرات أدق بكثير، لكن الفكرة نفسها." }], 1.1, 5.0, 11.13, 1.55, { fontSize: 20, color: C.background1, valign: "middle" });

s = slide("LIGHT", "فكرة AeroMind: أربع خطوات متصلة", `الفكرة ليست أربعة برامج منفصلة. هي نتيجة واحدة تنتقل بين أربع خطوات.
النموذج يتوقع أن المحرك 20 بقي له حوالي 17 دورة. ومنه نحسب احتمال العطل خلال الرحلات القادمة، ونشرح السبب. المدير ينشئ أمر فحص. والمهندس يرى نفس الرقم أمام المحرك في VR.
هذا الربط هو الإضافة الأساسية في مشروعي.`);
[["نتوقع", "احتمال العطل خلال الرحلات القادمة", "توقع الخطر"], ["نفهم", "المحرك من الداخل، وجسم الطائرة من الخارج", "إدارة الطائرات"], ["نتصرف", "أمر فحص يصل من المدير إلى المهندس", "المهندسون والمهام"], ["نرى", "المعلومة تظهر فوق المحرك نفسه", "تجربة VR"]].forEach(([h, d, m], i) => { const x = 9.83 - i * 3.043; box(s, x, 1.85, 2.8, 3.35); num(s, i + 1, x + 1.94, 2.1); tx(s, h, x + 0.3, 2.85, 2.2, 0.6, { fontSize: 28, bold: true, color: C.text2 }); tx(s, d, x + 0.3, 3.5, 2.2, 1.0, { fontSize: 18 }); tx(s, m, x + 0.3, 4.65, 2.2, 0.35, { fontSize: 14, bold: true, color: C.accent1 }); });
tx(s, "نتيجة النموذج نفسها تنتقل من التوقع إلى عين المهندس، والقرار يبقى له.", 0.7, 5.75, 11.93, 0.8, { fontSize: 22, bold: true, color: C.accent1, align: "center" });

s = slide("LIGHT", "كيف يعمل النظام؟ القراءات تدخل، والقرار للإنسان", `نبدأ من 14 حساسًا. نأخذ متوسط آخر 5 دورات حتى نقلل التشويش.
النموذج يعطي ثلاثة أشياء: العمر المتوقع، والمدى المحتمل للخطأ، وسبب التوقع.
بعدها يعمل الإنسان: مهندس يفحص، ومدير يعتمد.
النظام لا يصدر قرار صيانة ولا يسمح للطائرة بالإقلاع.
كل الحساب يتم داخل المتصفح، ولا تُرسل بيانات إلى أي خادم.`);
[["قراءات المحرك", "14 حساسًا"], ["تنظيف", "متوسط آخر 5 دورات"], ["نموذج الذكاء", "عمر ومدى وسبب"], ["فحص المهندس", "خطوات ونتيجة"], ["اعتماد المدير", "القرار النهائي"]].forEach(([h, d], i) => { const x = 10.43 - i * 2.4325, hum = i > 2; box(s, x, 1.8, 2.2, 1.45, hum ? C.text2 : C.background2); tx(s, h, x + 0.1, 1.98, 2.0, 0.45, { fontSize: 18, bold: true, align: "center", color: hum ? C.background1 : C.text2 }); tx(s, d, x + 0.1, 2.5, 2.0, 0.45, { fontSize: 14, align: "center", color: hum ? C.accent3 : C.accent6 }); if (i < 4) s.addShape(p.shapes.LINE, { x: x - 0.2325, y: 2.525, w: 0.2325, h: 0, line: { color: C.accent1, width: 2, beginArrowType: "triangle" } }); });
img(s, "crop-result.png", 0.7, 3.65, 5.6, 5.6 * 0.509319, "بطاقة النتيجة في الموقع: 17 دورة متبقية");
tx(s, "مثال حي من الموقع", 6.8, 3.75, 5.83, 0.5, { fontSize: 22, bold: true, color: C.text2 });
tx(s, [["توقع النموذج 17 دورة للمحرك 20."], ["العمر الحقيقي في ملف ناسا 16 دورة."], ["ظهر تنبيه واقتراح فحص، لا أمر بإيقاف الطائرة."]].map(([t], i) => ({ text: t, options: { bullet: true, rtlMode: true, align: "right", breakLine: i < 2, paraSpaceAfter: 8 } })), 6.8, 4.4, 5.83, 1.9, { fontSize: 20 });

s = slide("DARK", `النموذج نبّه إلى ${tp} من ${tp + fn} محركًا حرجًا`, `النموذج اسمه Gradient Boosting، ودربته على بيانات 100 محرك، ثم اختبرته على 100 محرك آخر لم يرها.
حرج يعني أن المتبقي 30 دورة أو أقل. كان عندنا ${tp + fn} محركًا حرجًا: نبّه إلى ${tp}، وفاته ${fn}. الثمانية ظهرت بمستوى "مراقبة" ولم يظهر أي منها "سليم".
متوسط الخطأ ${mae} دورة. الخطأ هنا محسوب بعد وضع حد أعلى 125 دورة، وبدون هذا الحد يكون جذر متوسط مربع الخطأ ${T.rmse_uncapped.toFixed(1)}.
قارنت أربع طرق. Random Forest وGradient Boosting متقاربان جدًا، واخترت الثاني لأنه أصغر ويعمل في المتصفح.
إذا سُئلت عن الدقة: لا أقول 97%. أقول إن الاستدعاء ${Math.round(T.alert.recall * 100)}% وإن هذه أهم نقطة أريد تحسينها.`);
const am = M.all_models_test;
s.addChart(p.charts.BAR, [{ name: "RMSE", labels: ["المتوسط الثابت", "Ridge", "Random Forest", "Gradient Boosting"], values: ["mean_baseline", "ridge", "random_forest", "gradient_boosting"].map((k) => +am[k].test_rmse_capped.toFixed(1)) }], { x: 0.6, y: 1.65, w: 6.6, h: 4.8, barDir: "bar", barGapWidthPct: 60, chartColors: ["5CD0EA"], catAxisOrientation: "maxMin", valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" }, showValue: true, dataLabelPosition: "outEnd", dataLabelColor: C.background1, dataLabelFontSize: 14, dataLabelFontFace: "+mn-lt", dataLabelFormatCode: "0.0", catAxisLabelColor: C.background1, catAxisLabelFontSize: 14, catAxisLabelFontFace: "+mn-lt", showLegend: false, showTitle: true, title: "خطأ التوقع بعدد الدورات، والأقل أفضل", titleColor: C.accent5, titleFontSize: 14, titleFontFace: "+mn-lt", altText: "مقارنة خطأ أربعة نماذج" });
[[mae, "دورة: متوسط الخطأ على 100 محرك جديد", C.accent3], [String(fp), "إنذار خاطئ واحد من 75 محركًا غير حرج", C.accent3], [String(fn), "محركات حرجة ظهرت «مراقبة» بدل «تنبيه»", "FFB27A"]].forEach(([a, b, c], i) => { tx(s, a, 10.73, 1.75 + i * 1.45, 1.9, 1.0, { fontSize: 48, bold: true, color: c, valign: "middle" }); tx(s, b, 7.6, 1.75 + i * 1.45, 2.95, 1.0, { fontSize: 18, color: C.background1, valign: "middle" }); });
tx(s, "بيانات محاكاة من ناسا، وليست قراءات طائرات حقيقية.", 7.6, 6.2, 5.03, 0.4, { fontSize: 14, color: C.accent5 });

s = slide("LIGHT", "نتوقع الخطر قبل حدوثه، ونقارن الخيارات", `هذه صفحة توقع الخطر. كل طائرة مكانها حسب المحرك الأخطر فيها.
أختار عدد الرحلات القادمة، فيحسب النموذج احتمال أن يصل المحرك إلى العطل. ثم يقارن بين الفحص الآن والانتظار، ويقترح، والمهندس يقرر.
النتيجة على 100 محرك جديد: من ${K.test.groups.high.engines} محركًا كان خطرها مرتفعًا، وصل ${K.test.groups.high.failed} إلى العطل خلال 30 دورة. ومن ${K.test.groups.low.engines} كان خطرها منخفضًا، وصلت ${K.test.groups.low.failed} إلى العطل، وهذا خطأ نعترف به.
نقول «خطر العطل» وليس «الحادث»: النموذج يتوقع تآكل المحرك فقط، ولا يتوقع كل أنواع الحوادث.
النموذج يحلل المحرك من الداخل. أما جسم الطائرة من الخارج فيفحصه المهندس ويسجله.
[إذا كان الموقع مفتوحًا: غيّر عدد الرحلات من 10 إلى 60 واترك الطائرات تتحرك.]`);
box(s, 0.7, 1.7, 7.4, 4.85); img(s, "crop-risk.png", 0.95, 1.99, 6.9, 6.9 * 640 / 1036, "صفحة توقع الخطر: خريطة الطائرات وبطاقة الطائرة AM-17");
[["نرى الأخطر أولًا", "كل طائرة في مكانها حسب خطر محركها."], ["نقارن قبل القرار", "الفحص الآن، أو بعد 10 رحلات، أو بعد 30."], ["خطر العطل، لا كل حادث", "النموذج يعرف تآكل المحرك فقط."]].forEach(([h, d], i) => { tx(s, h, 8.6, 1.8 + i * 1.6, 4.03, 0.5, { fontSize: 22, bold: true, color: i === 2 ? C.accent2 : C.accent1 }); tx(s, d, 8.6, 2.3 + i * 1.6, 4.03, 0.9, { fontSize: 18 }); });

s = slide("DARK", "المهندس يرى المعلومة أمام المحرك", `ما ترونه هو واقع افتراضي VR، أي أن المكان كله مرسوم. يعمل على الشاشة أو على هاتف داخل نظارة Cardboard.
الفكرة المستقبلية هي الواقع المختلط MR: نفس اللوحات فوق محرك حقيقي. هذه لم نبنها، لأنها تحتاج إلى نظارة خاصة.
الرقم 17 على اللوحة يحسبه النموذج فعلًا وقت تشغيل التجربة.
أما الشرخ الأحمر على الريشة فهو سيناريو تمثيلي كتبناه لنشرح خطوة الفحص. النموذج لا يرى الشروخ.`);
img(s, "vr-reasoning.jpg", 0.7, 1.65, 8.0, 4.5, "لوحات توقع العمر والخطوة المقترحة حول المحرك في VR");
[["يعمل فعلًا", C.accent4, "العمر المتوقع والمدى والسبب، من النموذج نفسه"], ["سيناريو تمثيلي", C.accent2, "الشرخ على الريشة وخطوات المعالجة"], ["مستقبلي", C.accent6, "نظارة واقع مختلط فوق محرك حقيقي"]].forEach(([h, c, d], i) => { chip(s, h, 10.73, 1.75 + i * 1.5, 1.9, c); tx(s, d, 9.1, 2.25 + i * 1.5, 3.53, 0.8, { fontSize: 18, color: C.background1 }); });

s = slide("LIGHT", "النموذج الأولي: ما يعمل وما لا يعمل بعد", `هذه الشريحة هي أهم شريحة للأمانة.
العمود الأخضر يمكن أن أشغله أمامكم الآن، وبدون إنترنت.
العمود البرتقالي تمثيل لشرح الفكرة.
والعمود الرمادي لم نفعله بعد.
استخدمت أداة ذكاء اصطناعي هي Claude Code في كتابة أجزاء كبيرة من الكود، وأستطيع أن أشرح دور كل جزء.
[مهم: لا تقل الجملة الأخيرة إلا بعد أن تراجع دليل الاستعداد.]`);
[["يعمل الآن", C.accent4, ["توقع خطر العطل", "شرح سبب كل توقع", "مقارنة خيارات الفحص", "لوحة وإدارة للطائرات", "أوامر فحص محفوظة"]], ["محاكاة", C.accent2, ["بيانات المحركات من محاكي ناسا", "حظيرة الطائرات في VR", "شرخ الريشة", "المئة محرك كأنها أسطول"]], ["لم يُنفذ بعد", C.accent6, ["تجربة مع شركة طيران", "بيانات طائرات حقيقية", "نظارة واقع مختلط", "اعتماد رسمي"]]].forEach(([h, c, l], i) => { const x = 8.79 - i * 4.045; box(s, x, 1.75, 3.84, 3.9); chip(s, h, x + 1.74, 2.05, 1.8, c); tx(s, l.map((t, j) => ({ text: t, options: { bullet: true, rtlMode: true, align: "right", breakLine: j < l.length - 1, paraSpaceAfter: 9 } })), x + 0.3, 2.65, 3.24, 2.9, { fontSize: 19 }); });
tx(s, "بُني المشروع بمساعدة أداة الذكاء الاصطناعي Claude Code، ودورها موضح في وثائق المشروع.", 0.7, 5.95, 11.93, 0.5, { fontSize: 18, bold: true, color: C.accent1 });

s = slide("LIGHT", "تدخل شركة الطيران على مراحل، دون تغيير أنظمتها", `لا نطلب من الشركة أن تغير شيئًا في البداية.
المرحلة الأولى أنجزناها: محاكاة على بيانات ناسا.
في الثانية تعطينا الشركة سجلات قديمة، ونقارن توقعنا بما حدث فعلًا.
في الثالثة يرى المهندسون التنبيهات ويقيّمونها، لكن العمل يستمر كالمعتاد.
وفي الرابعة فقط يمكن الربط بنظام الشركة بعد الموافقات.
ليست لدينا شراكة مع أي شركة حتى الآن.`);
[["محاكاة", "بيانات ناسا", "أُنجزت"], ["سجلات قديمة", "نقارن التوقع بما حدث", "التالية"], ["تقييم المهندسين", "تنبيهات لا تؤثر في العمل", "لاحقًا"], ["ربط محدود", "بعد التحقق والموافقات", "لاحقًا"]].forEach(([h, d, st], i) => { const x = 9.83 - i * 3.043; if (i < 3) s.addShape(p.shapes.LINE, { x: x - 1.35, y: 2.28, w: 2.47, h: 0, line: { color: C.accent5, width: 3 } }); num(s, i + 1, x + 1.12, 2.0, i ? C.accent6 : C.accent4); tx(s, h, x, 2.8, 2.8, 0.5, { fontSize: 22, bold: true, align: "center", color: C.text2 }); tx(s, d, x, 3.35, 2.8, 0.8, { fontSize: 17, align: "center" }); tx(s, st, x, 4.15, 2.8, 0.4, { fontSize: 14, bold: true, align: "center", color: i ? C.accent6 : C.accent4 }); });
box(s, 0.7, 4.95, 11.93, 1.6); tx(s, "ما نحتاجه من الشركة في المرحلة الثانية", 1.1, 5.12, 11.13, 0.45, { fontSize: 20, bold: true, color: C.accent1 });
tx(s, "ملف قراءات لكل رحلة، وسجل تغيير القطع، وإذن بالقراءة فقط. ثم نعيد تدريب النموذج على نوع محركها.", 1.1, 5.62, 11.13, 0.8, { fontSize: 19 });

s = slide("LIGHT", "الأثر: نفصل بين ما قسناه وما نتوقعه", `على اليمين أرقام قسناها على 100 محرك في المحاكاة.
على اليسار فوائد محتملة. لم نقس أيًا منها، وتحتاج إلى تجربة مع شركة.
نسبة عمر المحرك: لو فحصنا كل المحركات في موعد ثابت آمن، نستخدم ${pc(K.life.fixed)} من عمرها. ولو فحصنا عند أول تنبيه خطر، نستخدم ${pc(K.life.condition)}. هذا من محاكاة ناسا، وليس من شركة.
وفي المحاكاة نفسها، المحرك المتآكل يستهلك وقودًا أكثر بنحو ${K.fuel.worn_vs_healthy_pct.toFixed(1)}%.
الاستدامة هنا فكرة بسيطة: نستخدم القطعة طوال عمرها الآمن. خامات أقل ونفايات أقل.
إذا سألوا كم سيوفر المشروع: لا أعرف بعد، والإجابة تأتي من المرحلة الثانية.`);
[["قسناه في المحاكاة", C.accent4, [`خطأ متوسط ${mae} دورة`, `تنبيه لـ ${tp} من ${tp + fn} محركًا حرجًا`, "إنذار خاطئ واحد من 75", `استخدام ${pc(K.life.condition)} من عمر المحرك بدل ${pc(K.life.fixed)}`], 6.87], ["نتوقعه ولم نقسه", C.accent2, ["وقت أطول للتخطيط قبل العطل", "استبدال أقل لقطع صالحة", "خامات ونفايات أقل", "وصول أسرع إلى المعلومة"], 0.7]].forEach(([h, c, l, x]) => { box(s, x, 1.75, 5.76, 3.5); chip(s, h, x + 2.96, 2.05, 2.4, c); tx(s, l.map((t, j) => ({ text: t, options: { bullet: true, rtlMode: true, align: "right", breakLine: j < 3, paraSpaceAfter: 8 } })), x + 0.4, 2.75, 4.96, 2.3, { fontSize: 20 }); });
box(s, 0.7, 5.5, 11.93, 1.05, C.text2); tx(s, "البيئة: نستخدم القطعة طوال عمرها الآمن، فتقل الخامات والنفايات.", 1.1, 5.5, 11.13, 1.05, { fontSize: 21, bold: true, color: C.background1, valign: "middle", align: "center" });

s = slide("LIGHT", "تعلمنا من خطأ، وهذه خطوتنا التالية", `هذه أهم قصة في المشروع.
النسخة الأولى أعطت دقة 97.6%. ثم راجعنا المشروع بمساعدة أداة الذكاء الاصطناعي، فتبيّن أن البيانات نحن من صنعناها بمعادلة، فكان النموذج يحفظ معادلتنا.
بدأنا من جديد ببيانات ناسا. الرقم أصبح أصعب، لكنه أصدق.
الخطوة القادمة: تقليل المحركات الثمانية التي فاتت، ثم إضافة ظروف طيران وأعطال أخرى، ثم عرض النظام على مهندسي صيانة.`);
box(s, 6.87, 1.75, 5.76, 4.8, C.text2); tx(s, "97.6%", 7.27, 2.0, 4.96, 1.0, { fontSize: 54, rtlMode: false, bold: true, color: "FFB27A" });
tx(s, "دقة نسختنا الأولى. كانت خادعة، لأننا صنعنا البيانات بأنفسنا، فحفظ النموذج معادلتنا.", 7.27, 3.05, 4.96, 1.3, { fontSize: 20, color: C.background1 });
tx(s, "أعدنا البناء على بيانات ناسا، وفصلنا محركات التدريب عن محركات الاختبار.", 7.27, 4.75, 4.96, 1.3, { fontSize: 20, bold: true, color: C.accent3 });
[["نقلل الحالات الفائتة", "بمتابعة اتجاه التغير عبر الزمن"], ["نضيف ظروفًا وأعطالًا أخرى", "من ملفات FD002 إلى FD004"], ["نعرضه على مهندسي صيانة", "ونسجل ملاحظاتهم"]].forEach(([h, d], i) => { const y = 1.95 + i * 1.6; num(s, i + 1, 5.9, y); tx(s, h, 0.7, y, 4.95, 0.5, { fontSize: 22, bold: true, color: C.text2 }); tx(s, d, 0.7, y + 0.5, 4.95, 0.5, { fontSize: 18, color: C.accent6 }); });

s = slide("CLOSING", "نعرف مبكرًا، والقرار للمهندس", `الخلاصة: نعرف مبكرًا، ونفهم السبب، والقرار يبقى للمهندس.
يمكنكم الآن اختيار أي رقم من 1 إلى 100، وأشغّل النموذج على هذا المحرك أمامكم.
شكرًا لكم.
[افتح مختبر الذكاء قبل العرض. إذا اختارت اللجنة المحرك 18 فهو مثال أخطأ فيه النموذج، فاشرح الخطأ بهدوء.]`);
tx(s, "AeroMind نموذج أولي لدعم القرار. لا يستبدل المهندس، ولا يعتمد صيانة، ولا يضمن منع الأعطال.", 4.7, 2.3, 7.93, 1.1, { fontSize: 22, color: C.accent5 });
box(s, 4.7, 3.9, 7.93, 1.5, C.accent1); tx(s, "اختاروا رقمًا من 1 إلى 100، ولنجرب النموذج عليه الآن", 5.0, 3.9, 7.33, 1.5, { fontSize: 24, bold: true, color: C.background1, valign: "middle", align: "center" });
tx(s, "سيف الدين وسام السيد", 4.7, 6.0, 7.93, 0.5, { fontSize: 18, color: C.accent3 });
s.addImage({ path: path.join(R, "presentation/source/engine.png"), x: 0.7, y: 3.75, w: 3.7, h: 3.7 * 430 / 896, altText: "رسم محرك AeroMind" });

(async () => {
  await p.writeFile({ fileName: OUT });
  // Theme colours plus an Arabic (complex-script) theme font.
  const z = await JSZip.loadAsync(fs.readFileSync(OUT));
  for (const f of Object.keys(z.files).filter((f) => /theme\/theme\d+\.xml$/.test(f))) {
    let x = await z.file(f).async("string");
    for (const [k, v] of Object.entries(colors)) x = x.replace(new RegExp(`<a:${k}>.*?</a:${k}>`, "s"), `<a:${k}><a:srgbClr val="${v}"/></a:${k}>`);
    x = x.replace(/<a:cs typeface=""\s*\/>/g, `<a:cs typeface="${FONT}"/>`); z.file(f, x);
  }
  fs.writeFileSync(OUT, await z.generateAsync({ type: "nodebuffer", compression: "DEFLATE" })); console.log(n, "slides");
})();
