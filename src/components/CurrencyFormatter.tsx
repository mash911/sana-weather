"use client";

import { Check, Clipboard, ImageUp, Loader2, ScanSearch } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  CURRENCY_FIELD_LABELS,
  CURRENCY_ORDER,
  createEmptyCurrencyRows,
  formatCurrencyRowsForCopy,
  isCompleteCurrencyParseResult,
  mergeCurrencyParseResults,
  parseCurrencyOcrWords,
  parseCurrencyTsv,
  parseCurrencyText,
  type CurrencyCode,
  type CurrencyField,
  type CurrencyRow
} from "@/src/lib/currency";

type CurrencyFormatterProps = {
  activeCopyKey: string | null;
  onCopy: (text: string, key: string) => void;
};

type OcrLoggerMessage = {
  status?: string;
  progress?: number;
};

type TesseractResultWithWords = {
  data: {
    text: string;
    tsv?: string | null;
    words?: Array<{
      text: string;
      bbox?: {
        x0: number;
        y0: number;
        x1: number;
        y1: number;
      };
    }>;
  };
};

const FIELD_ORDER: CurrencyField[] = ["newBuy", "newSell", "oldBuy", "oldSell"];

function CurrencyCopyButton({
  text,
  label,
  copyKey,
  activeCopyKey,
  onCopy
}: {
  text: string;
  label: string;
  copyKey: string;
  activeCopyKey: string | null;
  onCopy: (text: string, key: string) => void;
}) {
  const isCopied = activeCopyKey === copyKey;

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={!text}
      onClick={() => onCopy(text, copyKey)}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-navy-800 shadow-sm transition hover:border-navy-700 hover:bg-navy-50 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {isCopied ? <Check className="h-4 w-4" /> : <Clipboard className="h-4 w-4" />}
    </button>
  );
}

function RateInput({
  label,
  value,
  copyKey,
  activeCopyKey,
  onCopy,
  onChange
}: {
  label: string;
  value: string;
  copyKey: string;
  activeCopyKey: string | null;
  onCopy: (text: string, key: string) => void;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-1 rounded-lg border border-slate-200 bg-slate-50 p-2">
      <span className="text-xs font-black text-slate-500">{label}</span>
      <div className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-2">
        <CurrencyCopyButton
          text={value}
          label={`نسخ ${label}`}
          copyKey={copyKey}
          activeCopyKey={activeCopyKey}
          onCopy={onCopy}
        />
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          dir="ltr"
          inputMode="decimal"
          className="min-w-0 w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-center text-[clamp(1rem,1.7vw,1.7rem)] font-black tabular-nums text-navy-900 outline-none transition focus:border-navy-700 focus:ring-4 focus:ring-navy-100"
          placeholder="--"
        />
      </div>
    </label>
  );
}

function CurrencyRateGroup({
  title,
  buyValue,
  sellValue,
  buyCopyKey,
  sellCopyKey,
  activeCopyKey,
  onCopy,
  onBuyChange,
  onSellChange
}: {
  title: string;
  buyValue: string;
  sellValue: string;
  buyCopyKey: string;
  sellCopyKey: string;
  activeCopyKey: string | null;
  onCopy: (text: string, key: string) => void;
  onBuyChange: (value: string) => void;
  onSellChange: (value: string) => void;
}) {
  return (
    <div className="grid min-w-0 flex-1 gap-2 rounded-lg border border-slate-200 bg-white p-3">
      <h4 className="text-center text-sm font-black text-navy-900">{title}</h4>
      <div className="grid min-w-0 gap-2 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
        <RateInput
          label="الشراء"
          value={buyValue}
          copyKey={buyCopyKey}
          activeCopyKey={activeCopyKey}
          onCopy={onCopy}
          onChange={onBuyChange}
        />
        <RateInput
          label="المبيع"
          value={sellValue}
          copyKey={sellCopyKey}
          activeCopyKey={activeCopyKey}
          onCopy={onCopy}
          onChange={onSellChange}
        />
      </div>
    </div>
  );
}

function CurrencyCard({
  row,
  activeCopyKey,
  onCopy,
  onValueChange
}: {
  row: CurrencyRow;
  activeCopyKey: string | null;
  onCopy: (text: string, key: string) => void;
  onValueChange: (code: CurrencyCode, field: CurrencyField, value: string) => void;
}) {
  return (
    <article className="rounded-lg border border-slate-200 bg-slate-50 p-3 shadow-soft">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-stretch">
        <CurrencyRateGroup
          title="الليرة الجديدة"
          buyValue={row.values.newBuy}
          sellValue={row.values.newSell}
          buyCopyKey={`currency-${row.code}-new-buy`}
          sellCopyKey={`currency-${row.code}-new-sell`}
          activeCopyKey={activeCopyKey}
          onCopy={onCopy}
          onBuyChange={(value) => onValueChange(row.code, "newBuy", value)}
          onSellChange={(value) => onValueChange(row.code, "newSell", value)}
        />

        <div className="flex min-h-[112px] flex-col items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-3 text-center lg:w-52 xl:w-56">
          <div className={`mb-2 h-2.5 w-2.5 rounded-full ${row.found ? "bg-navy-700" : "bg-slate-300"}`} />
          <h3 className="text-xl font-black text-navy-900">{row.arabicName}</h3>
          <p className="mt-1 text-sm font-black text-navy-700">{row.code}</p>
        </div>

        <CurrencyRateGroup
          title="الليرة القديمة"
          buyValue={row.values.oldBuy}
          sellValue={row.values.oldSell}
          buyCopyKey={`currency-${row.code}-old-buy`}
          sellCopyKey={`currency-${row.code}-old-sell`}
          activeCopyKey={activeCopyKey}
          onCopy={onCopy}
          onBuyChange={(value) => onValueChange(row.code, "oldBuy", value)}
          onSellChange={(value) => onValueChange(row.code, "oldSell", value)}
        />
      </div>
    </article>
  );
}

export default function CurrencyFormatter({ activeCopyKey, onCopy }: CurrencyFormatterProps) {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rows, setRows] = useState<CurrencyRow[]>(() => createEmptyCurrencyRows());
  const [missing, setMissing] = useState<string[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStatus, setOcrStatus] = useState("");
  const [error, setError] = useState("");

  const copyAllText = useMemo(() => formatCurrencyRowsForCopy(rows), [rows]);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(imageFile);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const updateValue = (code: CurrencyCode, field: CurrencyField, value: string) => {
    setRows((currentRows) =>
      currentRows.map((row) =>
        row.code === code
          ? {
              ...row,
              values: {
                ...row.values,
                [field]: value
              }
            }
          : row
      )
    );
  };

  const handleImageChange = (file: File | null) => {
    setImageFile(file);
    setError("");
    setMissing([]);
    setHasAnalyzed(false);
    setOcrProgress(0);
    setOcrStatus("");
    setRows(createEmptyCurrencyRows());
  };

  const analyzeImage = async () => {
    if (!imageFile || isAnalyzing) {
      return;
    }

    setIsAnalyzing(true);
    setError("");
    setMissing([]);
    setHasAnalyzed(false);
    setOcrProgress(0);
    setOcrStatus("بدء التحليل");

    try {
      const { createWorker, PSM } = await import("tesseract.js");
      const worker = await createWorker("eng", 1, {
        logger: (message: OcrLoggerMessage) => {
          if (typeof message.progress === "number") {
            setOcrProgress(Math.round(message.progress * 100));
          }

          if (message.status) {
            setOcrStatus(message.status);
          }
        }
      });

      await worker.setParameters({
        tessedit_pageseg_mode: PSM.SPARSE_TEXT
      });

      const result = (await worker.recognize(imageFile, {}, { text: true, tsv: true, hocr: true })) as TesseractResultWithWords;
      await worker.terminate();

      const tsvParsed = result.data.tsv ? parseCurrencyTsv(result.data.tsv) : null;
      const wordsParsed =
        result.data.words && result.data.words.length > 0 ? parseCurrencyOcrWords(result.data.words) : null;
      const textParsed = parseCurrencyText(result.data.text);

      const parsed =
        tsvParsed && isCompleteCurrencyParseResult(tsvParsed)
          ? tsvParsed
          : mergeCurrencyParseResults(
              ...[tsvParsed, wordsParsed, textParsed].filter((item): item is NonNullable<typeof item> => Boolean(item))
            );
      setRows(parsed.rows);
      setMissing(parsed.missing);
      setOcrProgress(100);
      setOcrStatus("اكتمل التحليل");
      setHasAnalyzed(true);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "تعذر تحليل الصورة");
      setHasAnalyzed(true);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const emptyValues = rows.flatMap((row) =>
    FIELD_ORDER.filter((field) => !row.values[field]).map((field) => `${row.arabicName}: ${CURRENCY_FIELD_LABELS[field]}`)
  );
  const alerts = hasAnalyzed ? [...missing, ...emptyValues.filter((item) => !missing.includes(item))] : [];
  const hasAnyValue = rows.some((row) => FIELD_ORDER.some((field) => row.values[field]));

  return (
    <section className="space-y-4 border-t border-slate-200 pt-5">
      <div className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-4 shadow-soft lg:flex-row lg:items-center">
        <div>
          <p className="text-sm font-bold uppercase text-navy-700">SANA Currency Formatter</p>
          <h2 className="text-2xl font-black text-navy-900">منسّق نشرة العملات</h2>
        </div>
        <button
          type="button"
          disabled={!hasAnyValue}
          onClick={() => onCopy(copyAllText, "currency-copy-all")}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {activeCopyKey === "currency-copy-all" ? <Check className="h-4 w-4" /> : <Clipboard className="h-4 w-4" />}
          نسخ الكل
        </button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[390px_1fr]">
        <aside className="space-y-4">
          <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-soft">
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <label
                htmlFor="currency-image"
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-black text-navy-900 transition hover:border-navy-700 hover:bg-navy-50"
              >
                <ImageUp className="h-4 w-4" />
                رفع صورة نشرة العملات
              </label>
              <input
                id="currency-image"
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(event) => handleImageChange(event.target.files?.[0] ?? null)}
              />
              <button
                type="button"
                disabled={!imageFile || isAnalyzing}
                onClick={analyzeImage}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-black text-white transition hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isAnalyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanSearch className="h-4 w-4" />}
                تحليل الصورة
              </button>
            </div>

            <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              {previewUrl ? (
                <img src={previewUrl} alt="معاينة نشرة العملات" className="max-h-[380px] w-full object-contain" />
              ) : (
                <div className="flex min-h-[220px] items-center justify-center text-sm font-bold text-slate-400">
                  لا توجد صورة
                </div>
              )}
            </div>

            {(isAnalyzing || ocrProgress > 0) && (
              <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="mb-2 flex items-center justify-between gap-3 text-xs font-black text-slate-600">
                  <span>{ocrStatus || "تحليل الصورة"}</span>
                  <span dir="ltr">{ocrProgress}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full rounded-full bg-navy-700 transition-all" style={{ width: `${ocrProgress}%` }} />
                </div>
              </div>
            )}
          </section>

          {(error || alerts.length > 0) && (
            <section className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-950 shadow-sm">
              <h3 className="mb-2 text-sm font-black">تنبيه</h3>
              {error && <p className="leading-7">{error}</p>}
              {alerts.length > 0 && (
                <ul className="space-y-1 text-sm leading-7">
                  {alerts.map((alert) => (
                    <li key={alert}>{alert}</li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </aside>

        <section className="space-y-3">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-center shadow-soft">
            <h3 className="text-lg font-black text-navy-900">الليرة القديمة</h3>
            <div className="rounded-lg bg-navy-50 px-3 py-2 text-sm font-black text-navy-900">العملات</div>
            <h3 className="text-lg font-black text-navy-900">الليرة الجديدة</h3>
          </div>

          <div className="grid gap-3">
            {CURRENCY_ORDER.map((code) => {
              const row = rows.find((item) => item.code === code);

              if (!row) {
                return null;
              }

              return (
                <CurrencyCard
                  key={row.code}
                  row={row}
                  activeCopyKey={activeCopyKey}
                  onCopy={onCopy}
                  onValueChange={updateValue}
                />
              );
            })}
          </div>
        </section>
      </div>
    </section>
  );
}
