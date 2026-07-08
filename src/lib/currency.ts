export const CURRENCY_ORDER = ["USD", "EUR", "TRY", "SAR"] as const;

export type CurrencyCode = (typeof CURRENCY_ORDER)[number];

export type CurrencyField = "newBuy" | "newSell" | "oldBuy" | "oldSell";

export type CurrencyValues = Record<CurrencyField, string>;

export type CurrencyRow = {
  code: CurrencyCode;
  arabicName: string;
  englishName: string;
  values: CurrencyValues;
  found: boolean;
  sourceText: string | null;
};

export type CurrencyParseResult = {
  rows: CurrencyRow[];
  missing: string[];
  orderedText: string;
};

export type OcrWord = {
  text: string;
  bbox?: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  };
};

export const CURRENCY_META: Record<
  CurrencyCode,
  {
    arabicName: string;
    englishName: string;
    aliases: string[];
  }
> = {
  USD: {
    arabicName: "الدولار الأمريكي",
    englishName: "US DOLLAR",
    aliases: ["USD", "USA", "US DOLLAR", "U.S. DOLLAR", "الدولار الأمريكي", "الدولار الامريكي"]
  },
  EUR: {
    arabicName: "اليورو",
    englishName: "EURO",
    aliases: ["EUR", "EURO", "اليورو", "يورو"]
  },
  TRY: {
    arabicName: "الليرة التركية",
    englishName: "TURKISH LIRA",
    aliases: ["TRY", "TURKISH LIRA", "TURKISH LIRE", "الليرة التركية", "ليرة تركية"]
  },
  SAR: {
    arabicName: "الريال السعودي",
    englishName: "SAUDI RIYAL",
    aliases: ["SAR", "SAUDI RIYAL", "SAUDI RIAL", "الريال السعودي", "ريال سعودي"]
  }
};

export const CURRENCY_FIELD_LABELS: Record<CurrencyField, string> = {
  newBuy: "شراء الليرة الجديدة",
  newSell: "مبيع الليرة الجديدة",
  oldBuy: "شراء الليرة القديمة",
  oldSell: "مبيع الليرة القديمة"
};

const EMPTY_VALUES: CurrencyValues = {
  newBuy: "",
  newSell: "",
  oldBuy: "",
  oldSell: ""
};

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
  "۹": "9"
};

type NumberMatch = {
  text: string;
  value: number;
  index: number;
};

type PositionedNumber = {
  text: string;
  value: number;
  x: number;
  y: number;
};

type PositionedWord = {
  text: string;
  left: number;
  top: number;
  width: number;
  height: number;
  blockNumber?: number;
  paragraphNumber?: number;
  lineNumber?: number;
};

export function createEmptyCurrencyRows(): CurrencyRow[] {
  return CURRENCY_ORDER.map((code) => ({
    code,
    arabicName: CURRENCY_META[code].arabicName,
    englishName: CURRENCY_META[code].englishName,
    values: { ...EMPTY_VALUES },
    found: false,
    sourceText: null
  }));
}

function toWesternDigits(value: string) {
  return value.replace(/[٠-٩۰-۹]/g, (digit) => ARABIC_DIGITS[digit] ?? digit);
}

function normalizeArabic(value: string) {
  return toWesternDigits(value)
    .replace(/[ًٌٍَُِّْـ]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/[ى]/g, "ي")
    .replace(/[ؤ]/g, "و")
    .replace(/[ئ]/g, "ي")
    .replace(/[ة]/g, "ه");
}

function normalizeOcrText(value: string) {
  return normalizeArabic(value)
    .replace(/[|؛،]/g, " ")
    .replace(/[–—−]/g, "-")
    .replace(/[٫]/g, ".")
    .replace(/[٬]/g, ",")
    .replace(/[^\S\r\n]+/g, " ")
    .replace(/\r/g, "")
    .trim();
}

function normalizeForSearch(value: string) {
  return normalizeOcrText(value)
    .toUpperCase()
    .replace(/[^\p{L}\p{N}.+\-\n ]/gu, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function numberValue(text: string) {
  const normalized = text.replace(/,/g, "");
  return Number.parseFloat(normalized);
}

function normalizeNumberText(text: string) {
  return toWesternDigits(text)
    .replace(/[٫]/g, ".")
    .replace(/[٬]/g, "")
    .replace(/,/g, ".")
    .trim();
}

function getNumbers(segment: string): NumberMatch[] {
  const matches = [...segment.matchAll(/[+-]?\d{1,6}(?:[.,]\d{1,4})?/g)];

  return matches
    .map((match) => ({
      text: match[0].replace(",", "."),
      value: numberValue(match[0]),
      index: match.index ?? 0
    }))
    .filter((match) => Number.isFinite(match.value));
}

function isCodeMatch(word: string, code: CurrencyCode) {
  const normalized = normalizeForSearch(word);
  return normalized === code || (code === "USD" && normalized === "USA");
}

function ocrNumberFromWord(word: OcrWord): PositionedNumber | null {
  if (!word.bbox) {
    return null;
  }

  const text = normalizeNumberText(word.text);

  if (!/^\d+(?:\.\d+)?$/.test(text)) {
    return null;
  }

  const value = Number.parseFloat(text);

  if (!Number.isFinite(value)) {
    return null;
  }

  return {
    text,
    value,
    x: word.bbox.x0,
    y: (word.bbox.y0 + word.bbox.y1) / 2
  };
}

function inferValuesFromOrderedNumbers(numbers: PositionedNumber[]): CurrencyValues | null {
  if (numbers.length < 6) {
    return null;
  }

  const sorted = [...numbers].sort((first, second) => first.x - second.x).slice(0, 6);

  return repairCurrencyValues({
    oldSell: sorted[1]?.text ?? "",
    oldBuy: sorted[2]?.text ?? "",
    newSell: sorted[4]?.text ?? "",
    newBuy: sorted[5]?.text ?? ""
  });
}

function inferValuesFromFourNumbers(numbers: PositionedNumber[]): CurrencyValues | null {
  if (numbers.length < 4) {
    return null;
  }

  const sorted = [...numbers].sort((first, second) => first.x - second.x).slice(0, 4);

  return repairCurrencyValues({
    oldSell: sorted[0]?.text ?? "",
    oldBuy: sorted[1]?.text ?? "",
    newSell: sorted[2]?.text ?? "",
    newBuy: sorted[3]?.text ?? ""
  });
}

function decimalPlaces(value: string) {
  const parts = value.split(".");
  return parts[1]?.length ?? 0;
}

function repairComparablePair(first: string, second: string) {
  const normalizedFirst = normalizeNumberText(first);
  const normalizedSecond = normalizeNumberText(second);
  const firstValue = Number.parseFloat(normalizedFirst);
  const secondValue = Number.parseFloat(normalizedSecond);

  if (!Number.isFinite(firstValue) || !Number.isFinite(secondValue)) {
    return { first: normalizedFirst, second: normalizedSecond };
  }

  const largerValue = Math.max(firstValue, secondValue);
  const smallerValue = Math.min(firstValue, secondValue);

  if (smallerValue <= 0 || largerValue / smallerValue <= 1.5) {
    return { first: normalizedFirst, second: normalizedSecond };
  }

  const largerText = firstValue >= secondValue ? normalizedFirst : normalizedSecond;
  const smallerText = firstValue >= secondValue ? normalizedSecond : normalizedFirst;
  const largerDigits = largerText.replace(".", "");
  const smallerDigits = smallerText.replace(".", "");
  const decimals = decimalPlaces(smallerText);
  let repairedSmaller = smallerText;

  for (let prefixLength = 1; prefixLength <= 2; prefixLength += 1) {
    const prefix = largerDigits.slice(0, prefixLength);
    const candidateDigits = prefix + smallerDigits;
    const integerLength = candidateDigits.length - decimals;
    const candidate =
      decimals > 0
        ? `${candidateDigits.slice(0, integerLength)}.${candidateDigits.slice(integerLength)}`
        : candidateDigits;
    const candidateValue = Number.parseFloat(candidate);

    if (!Number.isFinite(candidateValue) || candidateValue <= 0) {
      continue;
    }

    if (Math.max(candidateValue, largerValue) / Math.min(candidateValue, largerValue) <= 1.2) {
      repairedSmaller = candidate;
      break;
    }
  }

  if (firstValue >= secondValue) {
    return { first: normalizedFirst, second: repairedSmaller };
  }

  return { first: repairedSmaller, second: normalizedSecond };
}

function repairCurrencyValues(values: CurrencyValues): CurrencyValues {
  const oldPair = repairComparablePair(values.oldSell, values.oldBuy);
  const newPair = repairComparablePair(values.newSell, values.newBuy);

  return {
    oldSell: oldPair.first,
    oldBuy: oldPair.second,
    newSell: newPair.first,
    newBuy: newPair.second
  };
}

function collectRowNumbers(words: OcrWord[], codeWord: OcrWord) {
  if (!codeWord.bbox) {
    return [];
  }

  const rowCenter = (codeWord.bbox.y0 + codeWord.bbox.y1) / 2;
  const rowHeight = Math.max(codeWord.bbox.y1 - codeWord.bbox.y0, 10);

  return words
    .map(ocrNumberFromWord)
    .filter((item): item is PositionedNumber => Boolean(item))
    .filter((item) => Math.abs(item.y - rowCenter) <= rowHeight * 1.1)
    .filter((item) => item.x > codeWord.bbox!.x1 + 8)
    .sort((first, second) => first.x - second.x);
}

export function parseCurrencyOcrWords(words: OcrWord[]): CurrencyParseResult {
  const rows = createEmptyCurrencyRows();
  const missing: string[] = [];

  const parsedRows = rows.map((row) => {
    const codeWord = words.find((word) => isCodeMatch(word.text, row.code) && word.bbox);

    if (!codeWord) {
      missing.push(`لم يتم العثور على ${row.arabicName}`);
      return row;
    }

    const rowNumbers = collectRowNumbers(words, codeWord);
    const values = inferValuesFromOrderedNumbers(rowNumbers);

    if (!values) {
      missing.push(`${row.arabicName}: لم يتم العثور على القيم المطلوبة`);
      return {
        ...row,
        found: true,
        sourceText: codeWord.text
      };
    }

    return {
      ...row,
      found: true,
      sourceText: codeWord.text,
      values
    };
  });

  return {
    rows: parsedRows,
    missing,
    orderedText: formatCurrencyRowsForCopy(parsedRows)
  };
}

function tsvWordToPositionedWord(columns: string[]): PositionedWord | null {
  if (columns[0] !== "5") {
    return null;
  }

  const text = columns[11]?.trim();

  if (!text) {
    return null;
  }

  return {
    text,
    blockNumber: Number.parseInt(columns[2] ?? "", 10),
    paragraphNumber: Number.parseInt(columns[3] ?? "", 10),
    lineNumber: Number.parseInt(columns[4] ?? "", 10),
    left: Number.parseInt(columns[6] ?? "", 10),
    top: Number.parseInt(columns[7] ?? "", 10),
    width: Number.parseInt(columns[8] ?? "", 10),
    height: Number.parseInt(columns[9] ?? "", 10)
  };
}

function positionedWordToOcrWord(word: PositionedWord): OcrWord {
  return {
    text: word.text,
    bbox: {
      x0: word.left,
      y0: word.top,
      x1: word.left + word.width,
      y1: word.top + word.height
    }
  };
}

function parseTsvWords(tsv: string) {
  return tsv
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => line.split("\t"))
    .map(tsvWordToPositionedWord)
    .filter((word): word is PositionedWord => Boolean(word));
}

function lineKey(word: PositionedWord) {
  return `${word.blockNumber ?? -1}:${word.paragraphNumber ?? -1}:${word.lineNumber ?? -1}`;
}

function groupWordsByLine(words: PositionedWord[]) {
  const lines = new Map<string, PositionedWord[]>();

  for (const word of words) {
    const key = lineKey(word);
    const current = lines.get(key);

    if (current) {
      current.push(word);
      continue;
    }

    lines.set(key, [word]);
  }

  return [...lines.values()].map((lineWords) =>
    [...lineWords].sort((first, second) => first.left - second.left)
  );
}

function lineToNumbers(lineWords: PositionedWord[]) {
  return lineWords
    .filter((word) => isNumericWord(word.text))
    .map(positionedWordToOcrWord)
    .map(ocrNumberFromWord)
    .filter((item): item is PositionedNumber => Boolean(item))
    .sort((first, second) => first.x - second.x);
}

function inferValuesFromLine(lineWords: PositionedWord[]) {
  const numbers = lineToNumbers(lineWords);

  if (numbers.length >= 6) {
    return inferValuesFromOrderedNumbers(numbers);
  }

  return null;
}

function isNumericWord(text: string) {
  return /^\d+(?:[.,]\d+)?$/.test(normalizeNumberText(text));
}

function groupNumericBands(words: PositionedWord[]) {
  const numericWords = words.filter((word) => isNumericWord(word.text)).sort((first, second) => first.top - second.top || first.left - second.left);
  const bands: PositionedWord[][] = [];

  for (const word of numericWords) {
    const currentBand = bands[bands.length - 1];

    if (!currentBand) {
      bands.push([word]);
      continue;
    }

    const averageTop = currentBand.reduce((sum, item) => sum + item.top, 0) / currentBand.length;

    if (Math.abs(word.top - averageTop) <= 18) {
      currentBand.push(word);
      continue;
    }

    bands.push([word]);
  }

  return bands;
}

function bandToNumbers(band: PositionedWord[]) {
  return band
    .map(positionedWordToOcrWord)
    .map(ocrNumberFromWord)
    .filter((item): item is PositionedNumber => Boolean(item))
    .sort((first, second) => first.x - second.x);
}

function inferValuesFromBand(band: PositionedWord[]) {
  const numbers = bandToNumbers(band);

  if (numbers.length >= 6) {
    return inferValuesFromOrderedNumbers(numbers);
  }

  return null;
}

export function parseCurrencyTsv(tsv: string): CurrencyParseResult {
  const words = parseTsvWords(tsv);
  const codeWords = CURRENCY_ORDER.map((code) => ({
    code,
    word: words.find((item) => isCodeMatch(item.text, code))
  }));
  const bands = groupNumericBands(words);
  const rows = createEmptyCurrencyRows();
  const missing: string[] = [];

  const parsedRows = rows.map((row, index) => {
    const codeWord = codeWords.find((item) => item.code === row.code)?.word;

    if (!codeWord) {
      missing.push(`لم يتم العثور على ${row.arabicName}`);
      return row;
    }

    const previousCodeTop = codeWords[index - 1]?.word?.top ?? -Infinity;
    const nextCodeTop = codeWords[index + 1]?.word?.top ?? Infinity;

    const sameRowBand = bands.find((band) => {
      const averageTop = band.reduce((sum, item) => sum + item.top, 0) / band.length;
      return Math.abs(averageTop - codeWord.top) <= Math.max(codeWord.height, 18);
    });

    const aboveBand = [...bands]
      .filter((band) => {
        const averageTop = band.reduce((sum, item) => sum + item.top, 0) / band.length;
        return averageTop < codeWord.top && averageTop > previousCodeTop;
      })
      .sort((first, second) => {
        const firstTop = first.reduce((sum, item) => sum + item.top, 0) / first.length;
        const secondTop = second.reduce((sum, item) => sum + item.top, 0) / second.length;
        return secondTop - firstTop;
      })[0];

    const belowBand = [...bands]
      .filter((band) => {
        const averageTop = band.reduce((sum, item) => sum + item.top, 0) / band.length;
        return averageTop > codeWord.top && averageTop < nextCodeTop;
      })
      .sort((first, second) => {
        const firstTop = first.reduce((sum, item) => sum + item.top, 0) / first.length;
        const secondTop = second.reduce((sum, item) => sum + item.top, 0) / second.length;
        return firstTop - secondTop;
      })[0];

    const bandCandidates = [sameRowBand, aboveBand, belowBand].filter((band): band is PositionedWord[] => Boolean(band));
    const values = bandCandidates.map(inferValuesFromBand).find((candidate) => Boolean(candidate)) ?? null;

    if (!values) {
      missing.push(`${row.arabicName}: لم يتم العثور على القيم المطلوبة`);
      return {
        ...row,
        found: true,
        sourceText: codeWord.text
      };
    }

    return {
      ...row,
      found: true,
      sourceText: codeWord.text,
      values
    };
  });

  return {
    rows: parsedRows,
    missing,
    orderedText: formatCurrencyRowsForCopy(parsedRows)
  };
}

function aliasIndex(segment: string, code: CurrencyCode) {
  const normalizedSegment = normalizeForSearch(segment);
  const indexes = CURRENCY_META[code].aliases
    .map((alias) => normalizeForSearch(alias))
    .map((alias) => {
      if (/^[A-Z]{3}$/.test(alias)) {
        const match = normalizedSegment.match(new RegExp(`(^|[^A-Z])${alias}([^A-Z]|$)`));
        return match?.index ?? -1;
      }

      return normalizedSegment.indexOf(alias);
    })
    .filter((index) => index >= 0);

  return indexes.length > 0 ? Math.min(...indexes) : -1;
}

function aliasIndexes(segment: string, code: CurrencyCode) {
  const normalizedSegment = normalizeForSearch(segment);
  const indexes: number[] = [];

  for (const alias of CURRENCY_META[code].aliases.map((item) => normalizeForSearch(item))) {
    if (/^[A-Z]{3}$/.test(alias)) {
      const matcher = new RegExp(`(^|[^A-Z])${alias}([^A-Z]|$)`, "g");
      let match = matcher.exec(normalizedSegment);

      while (match) {
        indexes.push(match.index);
        match = matcher.exec(normalizedSegment);
      }
    } else {
      let index = normalizedSegment.indexOf(alias);

      while (index >= 0) {
        indexes.push(index);
        index = normalizedSegment.indexOf(alias, index + alias.length);
      }
    }
  }

  return [...new Set(indexes)].sort((first, second) => first - second);
}

function containsCurrency(segment: string, code: CurrencyCode) {
  return aliasIndex(segment, code) >= 0;
}

function buildCandidateSegments(text: string) {
  const normalized = normalizeOcrText(text);
  const lines = normalized
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const candidates: string[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    for (let size = 1; size <= 4; size += 1) {
      const slice = lines.slice(index, index + size);

      if (slice.length === size) {
        candidates.push(slice.join(" "));
      }
    }
  }

  return candidates;
}

function pickSixNumbers(segment: string, code: CurrencyCode) {
  const numbers = getNumbers(segment);

  if (numbers.length < 6) {
    return null;
  }

  const index = aliasIndex(segment, code);
  const numbersAfterAlias = numbers.filter((match) => match.index > index);
  const numbersBeforeAlias = numbers.filter((match) => match.index < index);

  if (index >= 0 && numbersAfterAlias.length >= 6) {
    return numbersAfterAlias.slice(0, 6);
  }

  if (index >= 0 && numbersBeforeAlias.length >= 6) {
    return numbersBeforeAlias.slice(-6);
  }

  return numbers.slice(0, 6);
}

function isCoherentGroup(group: NumberMatch[]) {
  const values = group.map((item) => Math.abs(item.value)).filter((value) => value > 0);

  if (values.length !== group.length) {
    return false;
  }

  return Math.max(...values) / Math.min(...values) <= 1.25;
}

function splitOldAndNewGroups(numbers: NumberMatch[]) {
  const firstGroup = numbers.slice(0, 3);
  const secondGroup = numbers.slice(3, 6);
  const firstAverage = firstGroup.reduce((sum, item) => sum + Math.abs(item.value), 0) / firstGroup.length;
  const secondAverage = secondGroup.reduce((sum, item) => sum + Math.abs(item.value), 0) / secondGroup.length;

  if (!isCoherentGroup(firstGroup) || !isCoherentGroup(secondGroup)) {
    return null;
  }

  const largerAverage = Math.max(firstAverage, secondAverage);
  const smallerAverage = Math.min(firstAverage, secondAverage);

  if (largerAverage / smallerAverage < 8) {
    return null;
  }

  return firstAverage >= secondAverage
    ? { oldGroup: firstGroup, newGroup: secondGroup }
    : { oldGroup: secondGroup, newGroup: firstGroup };
}

function buyAndSellFromGroup(group: NumberMatch[]) {
  const sorted = [...group].sort((first, second) => first.value - second.value);

  return {
    buy: sorted[0]?.text ?? "",
    sell: sorted[sorted.length - 1]?.text ?? ""
  };
}

function parseCurrencySegment(segment: string, code: CurrencyCode): CurrencyValues | null {
  const numbers = pickSixNumbers(segment, code);

  if (!numbers) {
    return null;
  }

  const groups = splitOldAndNewGroups(numbers);

  if (!groups) {
    return null;
  }

  const { oldGroup, newGroup } = groups;
  const oldValues = buyAndSellFromGroup(oldGroup);
  const newValues = buyAndSellFromGroup(newGroup);

  return {
    newBuy: newValues.buy,
    newSell: newValues.sell,
    oldBuy: oldValues.buy,
    oldSell: oldValues.sell
  };
}

function pairAverage(pair: NumberMatch[]) {
  return pair.reduce((sum, item) => sum + Math.abs(item.value), 0) / pair.length;
}

function pairSpread(pair: NumberMatch[]) {
  const values = pair.map((item) => Math.abs(item.value)).filter((value) => value > 0);

  if (values.length !== pair.length) {
    return Number.POSITIVE_INFINITY;
  }

  return Math.max(...values) / Math.min(...values);
}

function repairNumberMatchPair(pair: NumberMatch[]) {
  const repaired = repairComparablePair(pair[0]?.text ?? "", pair[1]?.text ?? "");

  return [
    {
      ...pair[0],
      text: repaired.first,
      value: Number.parseFloat(repaired.first)
    },
    {
      ...pair[1],
      text: repaired.second,
      value: Number.parseFloat(repaired.second)
    }
  ] as NumberMatch[];
}

function valuesFromTemplateNumbers(numbers: NumberMatch[]): CurrencyValues | null {
  let bestMatch: { oldPair: NumberMatch[]; newPair: NumberMatch[]; score: number } | null = null;

  for (let newIndex = numbers.length - 2; newIndex >= 2; newIndex -= 1) {
    const newPair = repairNumberMatchPair(numbers.slice(newIndex, newIndex + 2));

    if (pairSpread(newPair) > 1.25) {
      continue;
    }

    for (let oldIndex = newIndex - 2; oldIndex >= 0; oldIndex -= 1) {
      const oldPair = repairNumberMatchPair(numbers.slice(oldIndex, oldIndex + 2));
      const ratio = pairAverage(oldPair) / pairAverage(newPair);

      if (ratio < 50 || ratio > 150 || pairSpread(oldPair) > 1.25) {
        continue;
      }

      const score = newIndex * 100 - (newIndex - oldIndex);

      if (!bestMatch || score > bestMatch.score) {
        bestMatch = { oldPair, newPair, score };
      }
    }
  }

  if (!bestMatch) {
    return null;
  }

  return repairCurrencyValues({
    newBuy: bestMatch.newPair[1]?.text ?? "",
    newSell: bestMatch.newPair[0]?.text ?? "",
    oldBuy: bestMatch.oldPair[1]?.text ?? "",
    oldSell: bestMatch.oldPair[0]?.text ?? ""
  });
}

function parseOfficialContext(text: string, code: CurrencyCode) {
  const normalized = normalizeForSearch(text).replace(/\n+/g, " ");

  for (const index of aliasIndexes(normalized, code)) {
    const segment = normalized.slice(index, index + 280);
    const numbers = getNumbers(segment);

    for (let numberIndex = 0; numberIndex <= numbers.length - 6; numberIndex += 1) {
      const values = parseCurrencySegment(segment.slice(numbers[numberIndex].index), code);

      if (values) {
        return values;
      }
    }
  }

  return null;
}

function parseTemplateContext(text: string, code: CurrencyCode) {
  const normalized = normalizeForSearch(text).replace(/\n+/g, " ");

  for (const index of aliasIndexes(normalized, code)) {
    const segment = normalized.slice(Math.max(0, index - 220), index);
    const numbers = getNumbers(segment);
    const values = valuesFromTemplateNumbers(numbers);

    if (values) {
      return values;
    }
  }

  return null;
}

function findBestSegment(candidates: string[], code: CurrencyCode) {
  return candidates
    .filter((candidate) => containsCurrency(candidate, code))
    .map((candidate) => ({
      candidate,
      numbersCount: getNumbers(candidate).length,
      length: candidate.length
    }))
    .filter((item) => item.numbersCount >= 2)
    .sort((first, second) => {
      if (first.numbersCount >= 6 && second.numbersCount < 6) {
        return -1;
      }

      if (first.numbersCount < 6 && second.numbersCount >= 6) {
        return 1;
      }

      return first.length - second.length;
    })[0]?.candidate;
}

export function parseCurrencyText(rawText: string): CurrencyParseResult {
  const candidates = buildCandidateSegments(rawText);
  const rows = createEmptyCurrencyRows();
  const missing: string[] = [];

  const parsedRows = rows.map((row) => {
    const segment = findBestSegment(candidates, row.code);
    const values =
      (segment ? parseCurrencySegment(segment, row.code) : null) ??
      parseOfficialContext(rawText, row.code) ??
      parseTemplateContext(rawText, row.code);

    if (!segment && !values) {
      missing.push(`لم يتم العثور على ${row.arabicName}`);
      return row;
    }

    if (!values) {
      missing.push(`${row.arabicName}: لم يتم العثور على القيم المطلوبة`);
      return {
        ...row,
        found: true,
        sourceText: segment ?? null
      };
    }

    for (const field of Object.keys(values) as CurrencyField[]) {
      if (!values[field]) {
        missing.push(`${row.arabicName}: ${CURRENCY_FIELD_LABELS[field]}`);
      }
    }

    return {
      ...row,
      values,
      found: true,
      sourceText: segment ?? null
    };
  });

  return {
    rows: parsedRows,
    missing,
    orderedText: formatCurrencyRowsForCopy(parsedRows)
  };
}

export function formatCurrencyRowsForCopy(rows: CurrencyRow[]) {
  return rows
    .map((row) =>
      [
        row.arabicName,
        `الليرة الجديدة - الشراء: ${row.values.newBuy || "--"}`,
        `الليرة الجديدة - المبيع: ${row.values.newSell || "--"}`,
        `الليرة القديمة - الشراء: ${row.values.oldBuy || "--"}`,
        `الليرة القديمة - المبيع: ${row.values.oldSell || "--"}`
      ].join("\n")
    )
    .join("\n\n");
}

function countFilledValues(values: CurrencyValues) {
  return (Object.keys(values) as CurrencyField[]).filter((field) => Boolean(values[field])).length;
}

function isValidCurrencyNumber(value: string) {
  return /^\d+(?:\.\d{2})?$/.test(value);
}

function countValidValues(values: CurrencyValues) {
  return (Object.keys(values) as CurrencyField[]).filter((field) => isValidCurrencyNumber(values[field])).length;
}

function sanitizeCurrencyValues(values: CurrencyValues): CurrencyValues {
  return {
    newBuy: isValidCurrencyNumber(values.newBuy) ? values.newBuy : "",
    newSell: isValidCurrencyNumber(values.newSell) ? values.newSell : "",
    oldBuy: isValidCurrencyNumber(values.oldBuy) ? values.oldBuy : "",
    oldSell: isValidCurrencyNumber(values.oldSell) ? values.oldSell : ""
  };
}

function isBetterCurrencyRow(candidate: CurrencyRow, current: CurrencyRow) {
  const candidateCount = countValidValues(candidate.values);
  const currentCount = countValidValues(current.values);

  if (candidateCount !== currentCount) {
    return candidateCount > currentCount;
  }

  if (candidate.found !== current.found) {
    return candidate.found;
  }

  return false;
}

export function mergeCurrencyParseResults(...results: CurrencyParseResult[]): CurrencyParseResult {
  const mergedRows = createEmptyCurrencyRows();

  for (const result of results) {
    for (const row of result.rows) {
      const rowIndex = mergedRows.findIndex((item) => item.code === row.code);

      if (rowIndex < 0) {
        continue;
      }

      if (isBetterCurrencyRow(row, mergedRows[rowIndex])) {
        mergedRows[rowIndex] = {
          ...row,
          values: sanitizeCurrencyValues(row.values)
        };
      }
    }
  }

  const missing = mergedRows.flatMap((row) => {
    const missingFields = (Object.keys(row.values) as CurrencyField[]).filter((field) => !isValidCurrencyNumber(row.values[field]));

    if (!row.found) {
      return [`لم يتم العثور على ${row.arabicName}`];
    }

    if (missingFields.length === 4) {
      return [`${row.arabicName}: لم يتم العثور على القيم المطلوبة`];
    }

    return missingFields.map((field) => `${row.arabicName}: ${CURRENCY_FIELD_LABELS[field]}`);
  });

  return {
    rows: mergedRows,
    missing,
    orderedText: formatCurrencyRowsForCopy(mergedRows)
  };
}

export function isCompleteCurrencyParseResult(result: CurrencyParseResult) {
  return result.rows.every((row) =>
    (Object.keys(row.values) as CurrencyField[]).every((field) => isValidCurrencyNumber(row.values[field]))
  );
}
