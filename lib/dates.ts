// تواريخ محلية بصيغة date-only.
// السبب: new Date().toISOString() بترجع تاريخ UTC، فبين 12 بالليل و2-3 الفجر
// التاريخ بيتسجل يوم قبل. الدوال دي بترجع تاريخ الجهاز المحلي بنفس الصيغة.
export function localDateISO(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function localMonthKey(d: Date = new Date()): string {
  return localDateISO(d).slice(0, 7);
}
