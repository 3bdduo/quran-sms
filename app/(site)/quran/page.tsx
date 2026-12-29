"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, ExternalLink, Info } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Loader } from "@/components/ui/Loader";
import { quranContentApi } from "@/lib/resources";
import type { QuranAya, QuranHadithSources, QuranSource, QuranSuraResponse } from "@/lib/resources";
import { SURAHS, surahName } from "@/lib/surahs";

// ============================================================================
// صفحة القرآن الكريم — النص والترجمة والتفسير من QuranEnc، والحديث من HadeethEnc.
// كل النص بيتجاب وقت العرض، وكل آية/مقطع معاه سطر مصدره زي ما شروط IslamHouse بتطلب.
// ============================================================================

function isTafsirPassage(aya: QuranAya): aya is Extract<QuranAya, { text: string }> {
  return "text" in aya;
}

export default function QuranPage() {
  const [sources, setSources] = useState<QuranSource[]>([]);
  const [sourceKey, setSourceKey] = useState("arabic_moyassar");
  const [sura, setSura] = useState(1);
  const [data, setData] = useState<QuranSuraResponse | null>(null);
  const [hadith, setHadith] = useState<QuranHadithSources | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // قائمة المصادر — مرة واحدة عند فتح الصفحة
  useEffect(() => {
    let alive = true;
    quranContentApi
      .sources()
      .then((res) => {
        if (!alive) return;
        setSources(res.sources ?? []);
      })
      .catch(() => {
        /* القائمة لو فشلت، القراءة نفسها هتورّي الخطأ */
      });
    quranContentApi
      .hadithSources()
      .then((res) => alive && setHadith(res))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  // السورة المختارة من المصدر المختار
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    quranContentApi
      .sura(sourceKey, sura)
      .then((res) => {
        if (!alive) return;
        setData(res);
      })
      .catch((err: unknown) => {
        if (!alive) return;
        setData(null);
        setError(err instanceof Error ? err.message : "تعذّر تحميل النص دلوقتي");
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [sourceKey, sura]);

  // التفاسير العربية الأول، وبعدها الترجمات
  const tafsirs = useMemo(() => sources.filter((s) => s.kind === "tafsir"), [sources]);
  const translations = useMemo(() => sources.filter((s) => s.kind === "translation"), [sources]);
  const currentSource = data?.source ?? sources.find((s) => s.key === sourceKey) ?? null;

  return (
    <div className="relative py-12 sm:py-20 overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 pattern-star opacity-[0.06] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]"
      />
      <Container className="relative max-w-4xl">
        <SectionHeading
          eyebrow="المكتبة القرآنية"
          title="القرآن الكريم"
          description="النص والترجمة والتفسير من QuranEnc، والحديث من HadeethEnc — وكل نص معاه سطر مصدره، زي ما هو من غير أي تغيير."
        />

        {/* اختيار المصدر والسورة */}
        <div className="card p-5 sm:p-6 mt-10">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="quran-source">
                المصدر
              </label>
              <select
                id="quran-source"
                className="field field-select"
                value={sourceKey}
                onChange={(e) => setSourceKey(e.target.value)}
              >
                {tafsirs.length > 0 && (
                  <optgroup label="تفسير">
                    {tafsirs.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.title}
                        {s.version ? ` — إصدار ${s.version}` : ""}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="ترجمة">
                  {translations.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.title}
                      {s.version ? ` — ${s.version}` : ""}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="quran-sura">
                السورة
              </label>
              <select
                id="quran-sura"
                className="field field-select"
                value={sura}
                onChange={(e) => setSura(Number(e.target.value))}
              >
                {SURAHS.map((s) => (
                  <option key={s.number} value={s.number}>
                    {s.number}. {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {currentSource && (
            <p className="mt-4 flex items-start gap-2 text-xs font-bold text-ink-mute leading-relaxed">
              <Info size={15} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
              <span>{currentSource.source}</span>
            </p>
          )}
        </div>

        {/* النص */}
        <div className="mt-6">
          {loading && (
            <div className="card p-10 flex justify-center">
              <Loader />
            </div>
          )}

          {!loading && error && (
            <div className="card p-6 text-center">
              <p className="font-bold text-ink">{error}</p>
              <p className="mt-2 text-sm text-ink-mute">
                جرّب تغيّر المصدر أو السورة، ولو المشكلة مستمرة جرّب تاني بعد شوية.
              </p>
            </div>
          )}

          {!loading && !error && data && (
            <>
              <h2 className="font-ruqaa font-bold text-2xl sm:text-3xl text-ink mb-4">
                سورة {surahName(data.sura)}
              </h2>

              <div className="space-y-4">
                {data.ayas.map((aya, index) => (
                  <article key={`${data.source.key}-${index}`} className="card p-5 sm:p-6">
                      {isTafsirPassage(aya) ? (
                        <>
                          <div className="flex items-center justify-between gap-3 mb-3">
                            <span className="text-xs font-bold px-3 py-1 rounded-full bg-brand-soft text-brand-ink">
                              {aya.from_aya < 1
                                ? aya.type || "مقدمة السورة"
                                : aya.from_aya === aya.to_aya
                                  ? `الآية ${aya.from_aya}`
                                  : `الآيات ${aya.from_aya}–${aya.to_aya}`}
                            </span>
                            {aya.type && aya.from_aya >= 1 && (
                              <span className="text-xs text-ink-mute">{aya.type}</span>
                            )}
                          </div>
                          <p className="text-[1.05rem] sm:text-lg leading-[2.1] text-ink whitespace-pre-line">
                            {aya.text}
                          </p>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center gap-3 mb-3">
                            <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-full bg-brand-soft px-2 text-xs font-bold text-brand-ink">
                              {aya.aya}
                            </span>
                          </div>
                          <p
                            dir="rtl"
                            className="text-[1.5rem] sm:text-[1.75rem] font-bold leading-[2.2] text-ink"
                          >
                            {aya.arabic_text}
                          </p>
                          {aya.translation && (
                            <p
                              dir={data.source.direction}
                              className="mt-3 text-[0.98rem] leading-[1.95] text-ink-soft whitespace-pre-line"
                            >
                              {aya.translation}
                            </p>
                          )}
                        </>
                      )}

                      {/* سطر المصدر — شرط أساسي في عرض أي نص */}
                      <p className="mt-4 pt-3 border-t border-line text-xs font-bold text-ink-mute leading-relaxed">
                        {aya.source}
                      </p>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>

        {/* الحديث */}
        {hadith && (
          <div className="card p-6 sm:p-8 mt-10">
            <div className="flex items-center gap-2 mb-3">
              <BookOpen size={18} className="text-brand" aria-hidden="true" />
              <h2 className="font-ruqaa font-bold text-xl sm:text-2xl text-ink">الحديث النبوي</h2>
            </div>
            <p className="text-sm sm:text-base leading-[1.95] text-ink-soft">{hadith.note}</p>
            <div className="flex flex-wrap gap-3 mt-5">
              <Link
                href={hadith.site}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 min-h-11 px-5 rounded-full bg-brand text-on-brand text-sm font-bold sh-brand transition-transform hover:-translate-y-0.5"
              >
                موسوعة الحديث
                <ExternalLink size={15} aria-hidden="true" />
              </Link>
              <Link
                href={hadith.downloads}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 min-h-11 px-5 rounded-full bg-surface border border-line text-ink-soft text-sm font-bold sh-soft transition-colors hover:border-brand hover:text-brand-ink"
              >
                تحميل الأحاديث
                <ExternalLink size={15} aria-hidden="true" />
              </Link>
            </div>
            <p className="mt-4 text-xs font-bold text-ink-mute">{hadith.attribution}</p>
          </div>
        )}
      </Container>
    </div>
  );
}
