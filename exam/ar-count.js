// صياغة العدد والمعدود بالعربية الفصحى: آية واحدة / آيتان / ٣ آيات / ١١ آية
const AR = '٠١٢٣٤٥٦٧٨٩';
export const ar = (v) => String(v).replace(/[0-9]/g, (d) => AR[+d]);

// forms: { one, two, few, many } — «{}» بيتبدّل بالرقم العربي
export function counted(n, forms) {
  const v = Math.round(Number(n) || 0);
  const num = ar(v);
  if (v === 1) return forms.one;
  if (v === 2) return forms.two;
  if (v >= 3 && v <= 10) return forms.few.replace('{}', num);
  return forms.many.replace('{}', num);
}

// النسبة من نفس الأرقام المعروضة: الصح ÷ كلمات النطاق
export const pct = (correct, total) => Math.round(((Number(correct) || 0) / Math.max(1, Number(total) || 1)) * 100);

export const ayahs = (n) => counted(n, { one: 'آية واحدة', two: 'آيتان', few: '{} آيات', many: '{} آية' });
export const wordCount = (n) => counted(n, { one: 'كلمة واحدة', two: 'كلمتان', few: '{} كلمات', many: '{} كلمة' });
// صيغة النصب/الجر بعد الأفعال وحروف الجر: «ستقرأ آيتين»، «من كلمتين»
export const ayahsAcc = (n) => counted(n, { one: 'آية واحدة', two: 'آيتين', few: '{} آيات', many: '{} آية' });
export const wordCountAcc = (n) => counted(n, { one: 'كلمة واحدة', two: 'كلمتين', few: '{} كلمات', many: '{} كلمة' });
export const correctWords = (n) => counted(n, { one: 'كلمة صحيحة', two: 'كلمتان صحيحتان', few: '{} كلمات صحيحة', many: '{} كلمة صحيحة' });
export const extraWords = (n) => counted(n, { one: 'كلمة زائدة', two: 'كلمتان زائدتان', few: '{} كلمات زائدة', many: '{} كلمة زائدة' });
export const missingWords = (n) => counted(n, { one: 'كلمة ناقصة', two: 'كلمتان ناقصتان', few: '{} كلمات ناقصة', many: '{} كلمة ناقصة' });
export const wrongWords = (n) => counted(n, { one: 'كلمة خاطئة', two: 'كلمتان خاطئتان', few: '{} كلمات خاطئة', many: '{} كلمة خاطئة' });
export const unclearWords = (n) => counted(n, { one: 'كلمة غير واضحة', two: 'كلمتان غير واضحتين', few: '{} كلمات غير واضحة', many: '{} كلمة غير واضحة' });
