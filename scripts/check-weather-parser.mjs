import assert from "node:assert/strict";
import { parseWeatherText } from "../src/lib/weather.ts";

const sample = `دمشق :14 / 26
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

const parsed = parseWeatherText(sample);
assert.equal(parsed.foundCount, 14);
assert.deepEqual(parsed.missing, []);
assert.equal(parsed.rows[0].province, "دمشق");
assert.equal(parsed.rows[0].min, "14");
assert.equal(parsed.rows[0].max, "26");
assert.equal(parsed.rows[1].province, "ريف دمشق");
assert.equal(parsed.rows[1].min, "8");
assert.equal(parsed.rows[2].province, "إدلب");
assert.equal(parsed.rows[2].max, "24");

const withArabicDigits = parseWeatherText("ريف دمشق: ٨ / ٢٠\nدمشق: -٢ / ٩");
assert.equal(withArabicDigits.rows[0].min, "-2");
assert.equal(withArabicDigits.rows[0].max, "9");
assert.equal(withArabicDigits.rows[1].min, "8");
assert.equal(withArabicDigits.rows[1].max, "20");

const withDashRange = parseWeatherText("دمشق: 14-26");
assert.equal(withDashRange.rows[0].min, "14");
assert.equal(withDashRange.rows[0].max, "26");

console.log("weather parser checks passed");
