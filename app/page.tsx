"use client";

import { Check, Clipboard, RotateCcw, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import CurrencyFormatter from "@/src/components/CurrencyFormatter";
import { parseWeatherText, type WeatherRow } from "@/src/lib/weather";

const SAMPLE_TEXT = `دمشق :14 / 26
ريف دمشق-القلمون: 8/ 20
القنيطرة: 12 / 22
درعا: 14 / 27
السويداء: 11 / 22
حمص: 13 / 22
حماة: 15 / 25
اللاذقية:18 / 23
طرطوس: 17 / 24
حلب:16 /25
إدلب: 14 / 24
دير الزور: 16 / 33
الرقة: 14 / 30
الحسكة: 17 / 28`;

async function copyToClipboard(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  document.execCommand("copy");
  document.body.removeChild(textarea);
}

function CopyButton({
  text,
  label,
  copiedKey,
  activeKey,
  onCopy
}: {
  text: string | null;
  label: string;
  copiedKey: string;
  activeKey: string | null;
  onCopy: (text: string, key: string) => void;
}) {
  const isDisabled = !text;
  const isCopied = activeKey === copiedKey;

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={isDisabled}
      onClick={() => text && onCopy(text, copiedKey)}
      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-navy-800 shadow-sm transition hover:border-navy-700 hover:bg-navy-50 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {isCopied ? <Check className="h-4 w-4" /> : <Clipboard className="h-4 w-4" />}
    </button>
  );
}

function TemperatureCell({
  label,
  value,
  tone,
  copyKey,
  activeCopyKey,
  onCopy
}: {
  label: string;
  value: string | null;
  tone: "max" | "min";
  copyKey: string;
  activeCopyKey: string | null;
  onCopy: (text: string, key: string) => void;
}) {
  const toneClasses =
    tone === "max"
      ? {
          shell: "border-red-200 bg-red-50",
          header: "border-red-200 bg-red-100",
          label: "text-red-800",
          number: "text-red-950"
        }
      : {
          shell: "border-sky-200 bg-sky-50",
          header: "border-sky-200 bg-sky-100",
          label: "text-sky-800",
          number: "text-sky-950"
        };

  return (
    <div className={`grid min-h-[92px] grid-rows-[36px_1fr] overflow-hidden rounded-lg border ${toneClasses.shell}`}>
      <div className={`flex items-center justify-between border-b px-2 ${toneClasses.header}`}>
        <span className={`text-xs font-bold ${toneClasses.label}`}>{label}</span>
        <CopyButton
          text={value}
          label={`نسخ ${label}`}
          copiedKey={copyKey}
          activeKey={activeCopyKey}
          onCopy={onCopy}
        />
      </div>
      <div className={`flex items-center justify-center px-2 text-3xl font-black ${toneClasses.number}`} dir="ltr">
        {value ?? "--"}
      </div>
    </div>
  );
}

function WeatherCard({
  row,
  activeCopyKey,
  onCopy
}: {
  row: WeatherRow;
  activeCopyKey: string | null;
  onCopy: (text: string, key: string) => void;
}) {
  const isMissing = row.status === "missing";

  return (
    <article
      className={`rounded-lg border bg-white p-3 shadow-soft transition ${
        isMissing ? "border-dashed border-slate-300 opacity-70" : "border-slate-200"
      }`}
    >
      <div className="mb-3 flex min-h-8 items-center justify-between gap-3">
        <h2 className="text-lg font-black text-navy-900">{row.province}</h2>
        <span
          className={`h-2.5 w-2.5 rounded-full ${isMissing ? "bg-slate-300" : "bg-navy-700"}`}
          aria-label={isMissing ? "ناقصة" : "موجودة"}
        />
      </div>
      <div className="grid grid-cols-1 gap-2">
        <TemperatureCell
          label="العظمى"
          value={row.max}
          tone="max"
          copyKey={`${row.province}-max`}
          activeCopyKey={activeCopyKey}
          onCopy={onCopy}
        />
        <TemperatureCell
          label="الصغرى"
          value={row.min}
          tone="min"
          copyKey={`${row.province}-min`}
          activeCopyKey={activeCopyKey}
          onCopy={onCopy}
        />
      </div>
    </article>
  );
}

export default function Home() {
  const [rawText, setRawText] = useState(SAMPLE_TEXT);
  const [activeCopyKey, setActiveCopyKey] = useState<string | null>(null);
  const parsedWeather = useMemo(() => parseWeatherText(rawText), [rawText]);

  const handleCopy = async (text: string, key: string) => {
    await copyToClipboard(text);
    setActiveCopyKey(key);
    window.setTimeout(() => {
      setActiveCopyKey((current) => (current === key ? null : current));
    }, 1300);
  };

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <div className="mx-auto flex min-h-screen max-w-[1680px] flex-col px-4 py-5 sm:px-6 lg:px-8">
        <header className="mb-5 border-b border-slate-200 pb-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="mb-1 text-sm font-bold uppercase text-navy-700">
                SANA Weather Formatter
              </p>
              <h1 className="text-3xl font-black text-navy-900 sm:text-4xl">منسّق نشرة الطقس</h1>
              <div className="mt-2 space-y-1 text-sm font-bold text-slate-600">
                <p>تطوير المبرمج : أبو يحيى</p>
                <a className="inline-block text-navy-700 hover:text-navy-900" href="mailto:saida.mash@gmail.com">
                  saida.mash@gmail.com
                </a>
              </div>
            </div>
            <div className="grid grid-cols-3 overflow-hidden rounded-lg border border-slate-200 bg-white text-center shadow-sm">
              <div className="px-4 py-3">
                <p className="text-xs font-bold text-slate-500">الموجودة</p>
                <p className="text-xl font-black text-navy-900" dir="ltr">
                  {parsedWeather.foundCount}
                </p>
              </div>
              <div className="border-x border-slate-200 px-4 py-3">
                <p className="text-xs font-bold text-slate-500">الناقصة</p>
                <p className="text-xl font-black text-navy-900" dir="ltr">
                  {parsedWeather.missing.length}
                </p>
              </div>
              <div className="px-4 py-3">
                <p className="text-xs font-bold text-slate-500">القالب</p>
                <p className="text-xl font-black text-navy-900" dir="ltr">
                  14
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-5">
          <aside className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-soft">
              <div className="mb-3 flex items-center justify-between gap-3">
                <label htmlFor="raw-weather" className="text-base font-black text-navy-900">
                  النص الخام
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    title="إعادة المثال"
                    aria-label="إعادة المثال"
                    onClick={() => setRawText(SAMPLE_TEXT)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-navy-800 transition hover:border-navy-700 hover:bg-navy-50"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    title="مسح النص"
                    aria-label="مسح النص"
                    onClick={() => setRawText("")}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-navy-800 transition hover:border-navy-700 hover:bg-navy-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <textarea
                id="raw-weather"
                value={rawText}
                onChange={(event) => setRawText(event.target.value)}
                placeholder="دمشق :14 / 26"
                className="min-h-[310px] w-full resize-y rounded-lg border border-slate-200 bg-slate-50 p-3 leading-8 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-navy-700 focus:bg-white focus:ring-4 focus:ring-navy-100"
              />
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-soft">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-base font-black text-navy-900">النتيجة المرتبة</h2>
                <button
                  type="button"
                  onClick={() => handleCopy(parsedWeather.orderedText, "ordered-result")}
                  className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-3 py-2 text-sm font-bold text-white transition hover:bg-navy-800"
                >
                  {activeCopyKey === "ordered-result" ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Clipboard className="h-4 w-4" />
                  )}
                  نسخ النتيجة
                </button>
              </div>
              <textarea
                readOnly
                value={parsedWeather.orderedText}
                className="min-h-[250px] w-full resize-y rounded-lg border border-slate-200 bg-slate-50 p-3 leading-8 text-slate-800 outline-none"
              />
            </section>

            {parsedWeather.missing.length > 0 && (
              <section className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-950 shadow-sm lg:col-span-2">
                <h2 className="mb-2 text-sm font-black">محافظات ناقصة من النص</h2>
                <p className="leading-7">{parsedWeather.missing.join("، ")}</p>
              </section>
            )}

            {parsedWeather.unrecognizedLines.length > 0 && (
              <section className="rounded-lg border border-slate-200 bg-white p-4 text-slate-700 shadow-sm lg:col-span-2">
                <h2 className="mb-2 text-sm font-black text-navy-900">أسطر غير مقروءة</h2>
                <ul className="space-y-1 text-sm leading-7">
                  {parsedWeather.unrecognizedLines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </section>
            )}
          </aside>

          <section className="space-y-4">
            <div className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-soft sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-black text-navy-900">Preview</h2>
                <p className="text-sm font-bold text-slate-500">قالب الطقس حسب ترتيب التصميم</p>
              </div>
              <div className="rounded-lg bg-navy-50 px-3 py-2 text-sm font-black text-navy-900">
                14 محافظة
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
              {parsedWeather.rows.map((row) => (
                <WeatherCard
                  key={row.province}
                  row={row}
                  activeCopyKey={activeCopyKey}
                  onCopy={handleCopy}
                />
              ))}
            </div>
          </section>

          <CurrencyFormatter activeCopyKey={activeCopyKey} onCopy={handleCopy} />
        </div>
      </div>
    </main>
  );
}
