import { GOVERNORATES } from "@/lib/governorates";
import type {
  GovernorateId,
  ParseResult,
  WeatherValues,
} from "@/types/weather";

const ARABIC_DIGITS: Record<string, string> = {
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
  "۹": "9",
};

const INVISIBLE_FORMATTING = /\p{Cf}/gu;
const ARABIC_DIACRITICS = /[\u064B-\u065F\u0670]/g;
const TATWEEL = /\u0640/g;

export function normalizeWeatherText(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[٠-٩۰-۹]/g, (digit) => ARABIC_DIGITS[digit] ?? digit)
    .replace(INVISIBLE_FORMATTING, "")
    .replace(ARABIC_DIACRITICS, "")
    .replace(TATWEEL, "")
    .replace(/[°º˚]/g, "")
    .replace(/\u00A0/g, " ")
    .replace(/[：]/g, ":")
    .replace(/[／]/g, "/")
    .replace(/\s+/g, " ")
    .trim();
}

function compactArabicLabel(value: string): string {
  return normalizeWeatherText(value).replace(/[^\p{Script=Arabic}]/gu, "");
}

const ALIAS_INDEX = GOVERNORATES.flatMap((governorate) =>
  governorate.aliases.map((alias) => ({
    id: governorate.id,
    alias: normalizeWeatherText(alias),
    compactAlias: compactArabicLabel(alias),
  })),
).sort((a, b) => b.alias.length - a.alias.length);

function detectGovernorate(lineBeforeNumbers: string): GovernorateId | null {
  const cleanedName = lineBeforeNumbers
    .replace(/[:：\-–—|،,]+/g, " ")
    .replace(/[()[\]]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const compactName = compactArabicLabel(cleanedName);

  const match = ALIAS_INDEX.find(
    ({ alias, compactAlias }) =>
      cleanedName === alias ||
      cleanedName.startsWith(alias + " ") ||
      cleanedName.includes(alias) ||
      compactName === compactAlias ||
      compactName.includes(compactAlias),
  );

  return match?.id ?? null;
}

export function parseWeatherBulletin(rawText: string): ParseResult {
  const values: WeatherValues = {};
  const detected = new Set<GovernorateId>();
  const ignoredLines: string[] = [];

  const lines = rawText.split(/\r?\n/);

  for (const originalLine of lines) {
    const line = normalizeWeatherText(originalLine);
    if (!line) {
      continue;
    }

    const temperatures = line.match(/(-?\d{1,3})\s*\/\s*(-?\d{1,3})/);
    if (!temperatures || temperatures.index === undefined) {
      ignoredLines.push(originalLine.trim());
      continue;
    }

    const governorateId = detectGovernorate(
      line.slice(0, temperatures.index),
    );

    if (!governorateId) {
      ignoredLines.push(originalLine.trim());
      continue;
    }

    values[governorateId] = {
      min: Number(temperatures[1]),
      max: Number(temperatures[2]),
    };
    detected.add(governorateId);
  }

  const detectedIds = GOVERNORATES.map(({ id }) => id).filter((id) =>
    detected.has(id),
  );
  const missingIds = GOVERNORATES.map(({ id }) => id).filter(
    (id) => !detected.has(id),
  );

  return {
    values,
    detectedIds,
    missingIds,
    ignoredLines,
  };
}
