import assert from "node:assert/strict";
import { parseCurrencyOcrWords, parseCurrencyText, parseCurrencyTsv } from "../src/lib/currency.ts";

const sample = `
US DOLLAR USD 11300 11350 11250 113.00 113.50 112.50 الدولار الأمريكي
EURO EUR 13133.99 13199.33 13068.65 131.34 131.99 130.69 اليورو
TURKISH LIRA TRY 247.93 249.17 246.70 2.48 2.49 2.47 الليرة التركية
SAUDI RIYAL SAR 3011.17 3026.15 2996.18 30.11 30.26 29.96 الريال السعودي
`;

const parsed = parseCurrencyText(sample);

assert.equal(parsed.missing.length, 0);
assert.equal(parsed.rows[0].code, "USD");
assert.equal(parsed.rows[0].values.newBuy, "112.50");
assert.equal(parsed.rows[0].values.newSell, "113.50");
assert.equal(parsed.rows[0].values.oldBuy, "11250");
assert.equal(parsed.rows[0].values.oldSell, "11350");
assert.equal(parsed.rows[1].values.oldBuy, "13068.65");
assert.equal(parsed.rows[2].values.newSell, "2.49");
assert.equal(parsed.rows[3].values.oldSell, "3026.15");

const reversedGroups = parseCurrencyText("USD الدولار الأمريكي 112.50 113.50 113.00 11250 11350 11300");
assert.equal(reversedGroups.rows[0].values.newBuy, "112.50");
assert.equal(reversedGroups.rows[0].values.oldSell, "11350");

const missing = parseCurrencyText("US DOLLAR USD 11300 11350 11250 113.00 113.50 112.50");
assert.ok(missing.missing.length > 0);

const ocrParsed = parseCurrencyOcrWords([
  { text: "USD", bbox: { x0: 100, y0: 100, x1: 130, y1: 120 } },
  { text: "11300", bbox: { x0: 150, y0: 100, x1: 200, y1: 120 } },
  { text: "11350", bbox: { x0: 220, y0: 100, x1: 270, y1: 120 } },
  { text: "11250", bbox: { x0: 290, y0: 100, x1: 340, y1: 120 } },
  { text: "113.00", bbox: { x0: 360, y0: 100, x1: 420, y1: 120 } },
  { text: "113.50", bbox: { x0: 440, y0: 100, x1: 500, y1: 120 } },
  { text: "112.50", bbox: { x0: 520, y0: 100, x1: 580, y1: 120 } },
  { text: "EUR", bbox: { x0: 100, y0: 140, x1: 130, y1: 160 } },
  { text: "13133.99", bbox: { x0: 150, y0: 140, x1: 220, y1: 160 } },
  { text: "13199.33", bbox: { x0: 230, y0: 140, x1: 300, y1: 160 } },
  { text: "13068.65", bbox: { x0: 310, y0: 140, x1: 380, y1: 160 } },
  { text: "131.34", bbox: { x0: 390, y0: 140, x1: 450, y1: 160 } },
  { text: "131.99", bbox: { x0: 460, y0: 140, x1: 520, y1: 160 } },
  { text: "130.69", bbox: { x0: 530, y0: 140, x1: 590, y1: 160 } }
]);

assert.equal(ocrParsed.rows[0].values.oldSell, "11350");
assert.equal(ocrParsed.rows[0].values.oldBuy, "11250");
assert.equal(ocrParsed.rows[0].values.newSell, "113.50");
assert.equal(ocrParsed.rows[0].values.newBuy, "112.50");
assert.equal(ocrParsed.rows[1].values.oldSell, "13199.33");
assert.equal(ocrParsed.rows[1].values.newBuy, "130.69");

const tsvParsed = parseCurrencyTsv(
  [
    "5\t1\t1\t1\t1\t1\t100\t100\t30\t20\t95\tUSD",
    "5\t1\t1\t1\t1\t2\t150\t100\t50\t20\t95\t11300",
    "5\t1\t1\t1\t1\t3\t220\t100\t50\t20\t95\t11350",
    "5\t1\t1\t1\t1\t4\t290\t100\t50\t20\t95\t11250",
    "5\t1\t1\t1\t1\t5\t360\t100\t60\t20\t95\t113.00",
    "5\t1\t1\t1\t1\t6\t440\t100\t60\t20\t95\t113.50",
    "5\t1\t1\t1\t1\t7\t520\t100\t60\t20\t95\t112.50",
    "5\t1\t2\t1\t1\t1\t100\t140\t30\t20\t95\tEUR",
    "5\t1\t2\t1\t1\t2\t150\t140\t70\t20\t95\t13133.99",
    "5\t1\t2\t1\t1\t3\t230\t140\t70\t20\t95\t13199.33",
    "5\t1\t2\t1\t1\t4\t310\t140\t70\t20\t95\t13068.65",
    "5\t1\t2\t1\t1\t5\t390\t140\t60\t20\t95\t131.34",
    "5\t1\t2\t1\t1\t6\t460\t140\t60\t20\t95\t131.99",
    "5\t1\t2\t1\t1\t7\t530\t140\t60\t20\t95\t130.69"
  ].join("\n")
);

assert.equal(tsvParsed.rows[0].values.oldSell, "11350");
assert.equal(tsvParsed.rows[0].values.newBuy, "112.50");
assert.equal(tsvParsed.rows[1].values.oldBuy, "13068.65");
assert.equal(tsvParsed.rows[1].values.newSell, "131.99");

console.log("currency parser checks passed");
