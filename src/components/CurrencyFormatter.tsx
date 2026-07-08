"use client";

import { Check, Clipboard, FileDown, ImageUp, Loader2, ScanSearch } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  CURRENCY_FIELD_LABELS,
  CURRENCY_ORDER,
  createEmptyCurrencyRows,
  formatCurrencyRowsForCopy,
  type CurrencyParseResult,
  type CurrencyCode,
  type CurrencyField,
  type CurrencyValues,
  type CurrencyRow
} from "@/src/lib/currency";

type CurrencyFormatterProps = {
  activeCopyKey: string | null;
  onCopy: (text: string, key: string) => void;
};

const FIELD_ORDER: CurrencyField[] = ["newBuy", "newSell", "oldBuy", "oldSell"];
const HELPER_TEMPLATE_SIZE = {
  width: 1024,
  height: 1280
};
const HELPER_ROWS: Record<CurrencyCode, { top: number }> = {
  USD: { top: 402 },
  EUR: { top: 436 },
  TRY: { top: 569 },
  SAR: { top: 603 }
};
const HELPER_OLD_SELL_RECT = {
  left: 410,
  width: 90,
  height: 24
};
const HELPER_OLD_BUY_RECT = {
  left: 505,
  width: 95,
  height: 24
};
const TEMPLATE_WIDTH = 12;
const TEMPLATE_HEIGHT = 18;
const DIGIT_TEMPLATES: Record<string, number[][]> = {"0":[[0,240,240,504,1820,1804,1804,1804,1804,1804,1804,1804,1804,1820,1820,504,496,0],[0,120,120,508,396,1806,1806,1806,1798,1798,1806,1806,1806,1932,508,248,0,0],[0,112,112,504,1932,1804,1804,1804,1804,1804,1804,1804,1804,1804,1804,504,504,0]],"1":[[0,16,16,112,496,48,48,48,48,48,48,48,48,48,48,48,48,0],[0,8,8,248,1016,56,56,56,56,56,56,56,56,56,56,56,56,0],[0,56,56,248,1016,56,56,56,56,56,56,56,56,56,56,56,56,0]],"2":[[0,240,240,2040,12,12,12,12,24,112,112,224,384,1792,1792,2044,2044,0],[0,504,504,412,12,12,12,12,24,112,112,224,384,1920,1920,2044,2044,0],[0,252,252,396,14,6,12,12,60,120,192,384,384,1920,2046,510,0,0]],"3":[[0,2032,2032,1560,24,24,24,112,496,24,24,28,28,24,24,2040,480,0],[0,504,504,508,12,12,12,24,248,24,24,12,12,12,12,2040,496,0],[0,496,496,2040,24,24,24,112,496,120,120,24,28,24,24,2040,2016,0]],"4":[[0,0,28,28,60,56,124,216,156,408,2046,2046,24,24,28,0,0,0],[0,60,60,60,124,252,136,136,396,1804,2046,2046,2046,12,56,8,0,0]],"5":[[0,508,508,384,384,384,384,384,504,12,14,12,12,12,2040,496,0,0],[0,504,504,384,256,1792,1792,1792,2040,28,28,28,12,12,12,2040,480,0],[0,2040,2040,2040,1792,1792,1792,1792,2040,28,28,12,12,28,28,2040,496,0]],"6":[[0,124,124,252,384,384,1920,1920,2044,1926,1926,1798,1798,390,460,120,0,0],[0,248,248,504,1920,1792,1792,1792,2040,1804,1804,1804,1804,1804,1804,504,240,0],[0,124,124,192,384,384,440,440,508,1926,390,390,390,390,252,120,0,0]],"7":[[0,510,510,2046,12,12,56,56,56,112,112,240,240,192,192,192,0,0],[0,2046,2046,2046,12,12,56,56,120,112,112,240,240,192,192,192,0,0]],"8":[[0,248,248,508,388,396,396,396,508,396,1798,1798,1798,1798,508,248,0,0],[0,496,496,1948,1804,1804,1804,408,504,1804,1804,1804,1548,1804,1804,2040,248,0]],"9":[[0,240,240,504,1804,1804,1804,1796,1948,508,508,12,12,8,8,504,496,0],[0,120,120,508,390,1798,1926,1926,398,254,6,6,6,12,508,240,0,0],[0,248,248,396,262,262,1926,1926,510,254,6,4,4,12,504,448,0,0]]};
function loadImageElement(file: Blob) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("تعذر تجهيز الصورة"));
    };
    image.src = url;
  });
}

function normalizeOldCurrencyRate(rawText: string, code: CurrencyCode) {
  let cleaned = rawText
    .replace(/[Oo]/g, "0")
    .replace(/[Il|]/g, "1")
    .replace(/[Ss]/g, "5")
    .replace(/,/g, ".")
    .replace(/[^\d.]/g, "");

  if (!cleaned) {
    return "";
  }

  if ((cleaned.match(/\./g) ?? []).length > 1) {
    const [first, ...rest] = cleaned.split(".");
    cleaned = `${first}.${rest.join("")}`;
  }

  if (!cleaned.includes(".") && code !== "USD" && cleaned.length > 3) {
    cleaned = `${cleaned.slice(0, -2)}.${cleaned.slice(-2)}`;
  }

  const value = Number.parseFloat(cleaned);

  if (!Number.isFinite(value)) {
    return "";
  }

  if (code === "USD" && Number.isInteger(value)) {
    return String(Math.round(value));
  }

  return value.toFixed(2);
}

function normalizeHelperRate(rawText: string, code: CurrencyCode) {
  const cleaned = normalizeOldCurrencyRate(rawText, code);
  const value = Number.parseFloat(cleaned);

  if (!Number.isFinite(value)) {
    return "";
  }

  if (code === "USD") {
    return String(Math.round(value));
  }

  return value.toFixed(2);
}

function scaledHelperRect(
  imageWidth: number,
  imageHeight: number,
  rowTop: number,
  column: typeof HELPER_OLD_SELL_RECT
) {
  const scaleX = imageWidth / HELPER_TEMPLATE_SIZE.width;
  const scaleY = imageHeight / HELPER_TEMPLATE_SIZE.height;

  return {
    left: Math.round(column.left * scaleX),
    top: Math.round(rowTop * scaleY),
    width: Math.round(column.width * scaleX),
    height: Math.round(column.height * scaleY)
  };
}

type HelperCellRect = ReturnType<typeof scaledHelperRect>;

type HelperGlyphSegment = {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
  pixelCount: number;
};

function isHelperInkPixel(data: Uint8ClampedArray, index: number) {
  const red = data[index];
  const green = data[index + 1];
  const blue = data[index + 2];
  const gray = red * 0.299 + green * 0.587 + blue * 0.114;

  return gray < 135 && green < 165;
}

function countBits(value: number) {
  let count = 0;
  let current = value;

  while (current > 0) {
    count += current & 1;
    current >>= 1;
  }

  return count;
}

function normalizeSegmentToTemplate(ink: boolean[], cellWidth: number, segment: HelperGlyphSegment) {
  const rows: number[] = [];

  for (let targetY = 0; targetY < TEMPLATE_HEIGHT; targetY += 1) {
    let row = 0;
    const sourceYStart = segment.top + Math.floor((targetY * segment.height) / TEMPLATE_HEIGHT);
    const sourceYEnd = segment.top + Math.max(1, Math.ceil(((targetY + 1) * segment.height) / TEMPLATE_HEIGHT));

    for (let targetX = 0; targetX < TEMPLATE_WIDTH; targetX += 1) {
      const sourceXStart = segment.left + Math.floor((targetX * segment.width) / TEMPLATE_WIDTH);
      const sourceXEnd = segment.left + Math.max(1, Math.ceil(((targetX + 1) * segment.width) / TEMPLATE_WIDTH));
      let hasInk = false;

      for (let y = sourceYStart; y <= Math.min(segment.bottom, sourceYEnd); y += 1) {
        for (let x = sourceXStart; x <= Math.min(segment.right, sourceXEnd); x += 1) {
          if (ink[y * cellWidth + x]) {
            hasInk = true;
            break;
          }
        }

        if (hasInk) {
          break;
        }
      }

      if (hasInk) {
        row |= 1 << (TEMPLATE_WIDTH - targetX - 1);
      }
    }

    rows.push(row);
  }

  return rows;
}

function scoreTemplate(candidate: number[], template: number[]) {
  let score = 0;

  for (let index = 0; index < TEMPLATE_HEIGHT; index += 1) {
    score += countBits((candidate[index] ?? 0) ^ (template[index] ?? 0));
  }

  return score;
}

function recognizeDigitFromSegment(ink: boolean[], cellWidth: number, segment: HelperGlyphSegment) {
  const candidate = normalizeSegmentToTemplate(ink, cellWidth, segment);
  let bestDigit = "";
  let bestScore = Number.POSITIVE_INFINITY;

  for (const [digit, templates] of Object.entries(DIGIT_TEMPLATES)) {
    for (const template of templates) {
      const score = scoreTemplate(candidate, template);

      if (score < bestScore) {
        bestScore = score;
        bestDigit = digit;
      }
    }
  }

  return bestDigit;
}

function segmentHelperCell(imageData: ImageData) {
  const { width, height, data } = imageData;
  const ink = new Array<boolean>(width * height).fill(false);
  const columnCounts = new Array<number>(width).fill(0);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;

      if (isHelperInkPixel(data, index)) {
        ink[y * width + x] = true;
        columnCounts[x] += 1;
      }
    }
  }

  const segments: HelperGlyphSegment[] = [];
  let start = -1;

  for (let x = 0; x <= width; x += 1) {
    const hasInk = (columnCounts[x] ?? 0) > 0;

    if (hasInk && start < 0) {
      start = x;
      continue;
    }

    if ((hasInk || start < 0) && x < width) {
      continue;
    }

    const end = x - 1;
    let top = height;
    let bottom = 0;
    let pixelCount = 0;

    for (let glyphY = 0; glyphY < height; glyphY += 1) {
      for (let glyphX = start; glyphX <= end; glyphX += 1) {
        if (ink[glyphY * width + glyphX]) {
          top = Math.min(top, glyphY);
          bottom = Math.max(bottom, glyphY);
          pixelCount += 1;
        }
      }
    }

    if (pixelCount > 0) {
      segments.push({
        left: start,
        right: end,
        top,
        bottom,
        width: end - start + 1,
        height: bottom - top + 1,
        pixelCount
      });
    }

    start = -1;
  }

  return { ink, segments };
}

function recognizeHelperNumberCell(sourceCanvas: HTMLCanvasElement, rect: HelperCellRect, code: CurrencyCode) {
  const context = sourceCanvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    return "";
  }

  const imageData = context.getImageData(rect.left, rect.top, rect.width, rect.height);
  const { ink, segments } = segmentHelperCell(imageData);
  const raw = segments
    .filter((segment) => segment.pixelCount > 1)
    .map((segment) => {
      const isDot = segment.height <= Math.max(3, imageData.height * 0.24) && segment.top >= imageData.height * 0.58;
      return isDot ? "." : recognizeDigitFromSegment(ink, imageData.width, segment);
    })
    .join("");

  return normalizeHelperRate(raw, code);
}

async function analyzeHelperCurrencyImage(image: File) {
  const imageElement = await loadImageElement(image);
  const canvas = document.createElement("canvas");
  canvas.width = imageElement.naturalWidth;
  canvas.height = imageElement.naturalHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    throw new Error("تعذر قراءة الصورة");
  }

  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(imageElement, 0, 0);

  const valuesByCode: Partial<Record<CurrencyCode, CurrencyValues>> = {};

  for (const code of CURRENCY_ORDER) {
    const row = HELPER_ROWS[code];
    const oldSell = recognizeHelperNumberCell(
      canvas,
      scaledHelperRect(imageElement.naturalWidth, imageElement.naturalHeight, row.top, HELPER_OLD_SELL_RECT),
      code
    );
    const oldBuy = recognizeHelperNumberCell(
      canvas,
      scaledHelperRect(imageElement.naturalWidth, imageElement.naturalHeight, row.top, HELPER_OLD_BUY_RECT),
      code
    );
    const repaired = repairOldBuySellPair(oldSell, oldBuy);

    if (!repaired.sell || !repaired.buy) {
      continue;
    }

    valuesByCode[code] = {
      oldSell: repaired.sell,
      oldBuy: repaired.buy,
      newSell: newRateFromOldRate(repaired.sell),
      newBuy: newRateFromOldRate(repaired.buy)
    };
  }

  return buildCurrencyResultFromValues(valuesByCode);
}

function repairOldBuySellPair(sell: string, buy: string) {
  const sellValue = Number.parseFloat(sell);
  const buyValue = Number.parseFloat(buy);

  if (!Number.isFinite(sellValue) || !Number.isFinite(buyValue) || buyValue <= 0 || sellValue / buyValue <= 1.5) {
    return { sell, buy };
  }

  const sellDigits = sell.replace(".", "");
  const buyDigits = buy.replace(".", "");
  const decimals = buy.includes(".") ? 2 : 0;

  for (let prefixLength = 1; prefixLength <= 2; prefixLength += 1) {
    const candidateDigits = sellDigits.slice(0, prefixLength) + buyDigits;
    const integerLength = candidateDigits.length - decimals;
    const candidate =
      decimals > 0
        ? `${candidateDigits.slice(0, integerLength)}.${candidateDigits.slice(integerLength)}`
        : candidateDigits;
    const candidateValue = Number.parseFloat(candidate);

    if (Number.isFinite(candidateValue) && sellValue / candidateValue < 1.2) {
      return { sell, buy: decimals > 0 ? candidateValue.toFixed(2) : String(Math.round(candidateValue)) };
    }
  }

  return { sell, buy };
}

function newRateFromOldRate(oldRate: string) {
  const value = Number.parseFloat(oldRate);
  return Number.isFinite(value) ? (value / 100).toFixed(2) : "";
}

function buildCurrencyResultFromValues(valuesByCode: Partial<Record<CurrencyCode, CurrencyValues>>): CurrencyParseResult {
  const rows = createEmptyCurrencyRows().map((row) => {
    const values = valuesByCode[row.code];

    return values
      ? {
          ...row,
          values,
          found: true,
          sourceText: "official-table-grid"
        }
      : row;
  });
  const missing = rows.flatMap((row) => {
    const missingFields = FIELD_ORDER.filter((field) => !row.values[field]);

    if (!row.found) {
      return [`لم يتم العثور على ${row.arabicName}`];
    }

    return missingFields.map((field) => `${row.arabicName}: ${CURRENCY_FIELD_LABELS[field]}`);
  });

  return {
    rows,
    missing,
    orderedText: formatCurrencyRowsForCopy(rows)
  };
}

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

function formatCurrencyRowsForTabDelimited(rows: CurrencyRow[]) {
  return rows
    .map((row) =>
      [
        row.arabicName,
        row.values.newBuy || "--",
        row.values.newSell || "--",
        row.values.oldBuy || "--",
        row.values.oldSell || "--"
      ].join("\t")
    )
    .join("\r\n");
}

function encodeUtf16LeWithBom(text: string) {
  const bytes = new Uint8Array(text.length * 2 + 2);
  bytes[0] = 0xff;
  bytes[1] = 0xfe;

  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    const offset = index * 2 + 2;
    bytes[offset] = code & 0xff;
    bytes[offset + 1] = code >> 8;
  }

  return bytes;
}

function downloadTabDelimitedText(rows: CurrencyRow[]) {
  const text = formatCurrencyRowsForTabDelimited(rows);
  const blob = new Blob([encodeUtf16LeWithBom(text)], {
    type: "text/tab-separated-values;charset=utf-16le"
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "sana-currency-rates.txt";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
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
      setOcrStatus("قراءة القالب المحلي");
      setOcrProgress(45);
      const parsed: CurrencyParseResult = await analyzeHelperCurrencyImage(imageFile);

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
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => downloadTabDelimitedText(rows)}
            title="تنزيل ملف نصي مفصول بـ Tab"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-navy-900 bg-white px-4 py-2.5 text-sm font-bold text-navy-900 transition hover:bg-navy-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileDown className="h-4 w-4" />
            تحميل Text Tab
          </button>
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

