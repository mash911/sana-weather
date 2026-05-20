export const PROVINCE_ORDER = [
  "دمشق",
  "ريف دمشق",
  "إدلب",
  "حماة",
  "حمص",
  "اللاذقية",
  "طرطوس",
  "حلب",
  "دير الزور",
  "الرقة",
  "الحسكة",
  "درعا",
  "السويداء",
  "القنيطرة"
] as const;

export type ProvinceName = (typeof PROVINCE_ORDER)[number];

export type WeatherRow = {
  province: ProvinceName;
  min: string | null;
  max: string | null;
  sourceLine: string | null;
  status: "found" | "missing";
};

export type ParseWeatherResult = {
  rows: WeatherRow[];
  missing: ProvinceName[];
  orderedText: string;
  foundCount: number;
  unrecognizedLines: string[];
  duplicateLines: string[];
};

const DIGIT_MAP: Record<string, string> = {
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
  "۰": "0",
  "۱": "1",
  "۲": "2",
  "۳": "3",
  "۴": "4",
  "۵": "5",
  "۶": "6",
  "۷": "7",
  "۸": "8",
  "۹": "9"
};

const PROVINCE_ALIASES: Record<ProvinceName, string[]> = {
  دمشق: ["دمشق", "محافظة دمشق"],
  "ريف دمشق": ["ريف دمشق", "ريف دمشق القلمون", "ريف دمشق-القلمون", "القلمون"],
  إدلب: ["ادلب", "إدلب"],
  حماة: ["حماه", "حماة"],
  حمص: ["حمص"],
  اللاذقية: ["اللاذقية", "اللاذقيه"],
  طرطوس: ["طرطوس"],
  حلب: ["حلب"],
  "دير الزور": ["دير الزور", "ديرالزور"],
  الرقة: ["الرقة"],
  الحسكة: ["الحسكة", "الحسكه"],
  درعا: ["درعا"],
  السويداء: ["السويداء"],
  القنيطرة: ["القنيطرة", "القنيطره"]
};

export function toWesternDigits(value: string) {
  return value.replace(/[٠-٩۰-۹]/g, (digit) => DIGIT_MAP[digit] ?? digit);
}

function normalizeArabic(value: string) {
  return toWesternDigits(value)
    .replace(/[ًٌٍَُِّْـ]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/[ى]/g, "ي")
    .replace(/[ؤ]/g, "و")
    .replace(/[ئ]/g, "ي")
    .replace(/[ة]/g, "ه")
    .replace(/[–—−]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeProvinceText(value: string) {
  return normalizeArabic(value)
    .replace(/[:：]/g, " ")
    .replace(/[-_/\\|،,؛;()[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanTemperature(value: string, line: string, index: number) {
  const cleaned = toWesternDigits(value).replace(",", ".").replace(/^\+/, "");
  const previousCharacter = line[index - 1] ?? "";
  const withoutRangeDash = cleaned.startsWith("-") && /\d/.test(previousCharacter) ? cleaned.slice(1) : cleaned;

  return withoutRangeDash.endsWith(".0") ? withoutRangeDash.slice(0, -2) : withoutRangeDash;
}

function resolveProvinceName(rawName: string): ProvinceName | null {
  const normalizedName = normalizeProvinceText(rawName);

  if (!normalizedName) {
    return null;
  }

  if (normalizedName.includes("ريف دمشق") || normalizedName.includes("القلمون")) {
    return "ريف دمشق";
  }

  for (const province of PROVINCE_ORDER) {
    const aliases = PROVINCE_ALIASES[province]
      .map((alias) => normalizeProvinceText(alias))
      .sort((first, second) => second.length - first.length);

    if (aliases.some((alias) => normalizedName === alias || normalizedName.includes(alias))) {
      return province;
    }
  }

  return null;
}

function parseWeatherLine(line: string) {
  const normalizedLine = toWesternDigits(line).replace(/[–—−]/g, "-");
  const numbers = [...normalizedLine.matchAll(/[+-]?\d+(?:[.,]\d+)?/g)];

  if (numbers.length < 2) {
    return null;
  }

  const firstNumberIndex = numbers[0].index ?? normalizedLine.length;
  const namePart = normalizedLine.slice(0, firstNumberIndex);
  const province = resolveProvinceName(namePart);

  if (!province) {
    return null;
  }

  return {
    province,
    min: cleanTemperature(numbers[0][0], normalizedLine, numbers[0].index ?? 0),
    max: cleanTemperature(numbers[1][0], normalizedLine, numbers[1].index ?? 0)
  };
}

export function parseWeatherText(rawText: string): ParseWeatherResult {
  const byProvince = new Map<ProvinceName, Omit<WeatherRow, "status">>();
  const unrecognizedLines: string[] = [];
  const duplicateLines: string[] = [];

  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    const parsed = parseWeatherLine(line);

    if (!parsed) {
      unrecognizedLines.push(line);
      continue;
    }

    if (byProvince.has(parsed.province)) {
      duplicateLines.push(line);
    }

    byProvince.set(parsed.province, {
      province: parsed.province,
      min: parsed.min,
      max: parsed.max,
      sourceLine: line
    });
  }

  const rows: WeatherRow[] = PROVINCE_ORDER.map((province) => {
    const row = byProvince.get(province);

    if (!row) {
      return {
        province,
        min: null,
        max: null,
        sourceLine: null,
        status: "missing"
      };
    }

    return {
      ...row,
      status: "found"
    };
  });

  const missing = rows.filter((row) => row.status === "missing").map((row) => row.province);
  const orderedText = rows
    .map((row) => `${row.province}: ${row.min ?? "--"} / ${row.max ?? "--"}`)
    .join("\n");

  return {
    rows,
    missing,
    orderedText,
    foundCount: rows.length - missing.length,
    unrecognizedLines,
    duplicateLines
  };
}
