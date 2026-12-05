"use client";

import {
  DAYS,
  GOVERNORATE_BY_ID,
  WEATHER_CONDITIONS,
} from "@/lib/governorates";
import type {
  DayId,
  ParseResult,
  WeatherConditionId,
} from "@/types/weather";

interface WeatherInputProps {
  rawText: string;
  date: string;
  day: DayId;
  condition: WeatherConditionId;
  source: string;
  temperatureFontSize: number;
  parseResult: ParseResult | null;
  hasTemplateData: boolean;
  isExporting: boolean;
  exportError: string;
  exportSuccess: string;
  onRawTextChange: (value: string) => void;
  onDateChange: (value: string) => void;
  onDayChange: (value: DayId) => void;
  onConditionChange: (value: WeatherConditionId) => void;
  onSourceChange: (value: string) => void;
  onTemperatureFontSizeChange: (value: number) => void;
  onAnalyze: () => void;
  onFillTemplate: () => void;
  onExport: () => void;
}

export default function WeatherInput({
  rawText,
  date,
  day,
  condition,
  source,
  temperatureFontSize,
  parseResult,
  hasTemplateData,
  isExporting,
  exportError,
  exportSuccess,
  onRawTextChange,
  onDateChange,
  onDayChange,
  onConditionChange,
  onSourceChange,
  onTemperatureFontSizeChange,
  onAnalyze,
  onFillTemplate,
  onExport,
}: WeatherInputProps) {
  const missingNames =
    parseResult?.missingIds.map((id) => GOVERNORATE_BY_ID[id].name) ?? [];

  return (
    <aside className="control-panel" aria-label="لوحة تحكم النشرة">
      <div className="control-heading">
        <p className="eyebrow">أداة داخلية · وكالة سانا</p>
        <h1>مولّد نشرة الطقس</h1>
        <p>الصق النشرة، راجع القيم، ثم حمّل التصميم جاهزًا للنشر.</p>
      </div>

      <div className="field-group">
        <label htmlFor="weather-bulletin">نص نشرة الطقس</label>
        <textarea
          id="weather-bulletin"
          value={rawText}
          onChange={(event) => onRawTextChange(event.target.value)}
          placeholder={"دمشق: 21 / 33\nريف دمشق (القلمون): 16/ 28\n..."}
          spellCheck={false}
        />
        <p className="field-hint">الرقم الأول للصغرى، والثاني للعظمى.</p>
      </div>

      <div className="primary-actions">
        <button
          type="button"
          className="button button-primary"
          onClick={onAnalyze}
          disabled={!rawText.trim()}
        >
          تحليل النص
        </button>
        <button
          type="button"
          className="button button-secondary"
          onClick={onFillTemplate}
          disabled={!parseResult?.detectedIds.length}
        >
          تعبئة القالب
        </button>
      </div>

      {parseResult && (
        <div
          className={
            missingNames.length ? "notice notice-warning" : "notice notice-success"
          }
          role="status"
        >
          {missingNames.length ? (
            <>
              <strong>محافظات ناقصة ({missingNames.length})</strong>
              <span>{missingNames.join("، ")}</span>
            </>
          ) : (
            <>
              <strong>اكتملت القراءة</strong>
              <span>تم التعرف على المحافظات الأربع عشرة.</span>
            </>
          )}
        </div>
      )}

      <div className="settings-grid">
        <div className="field-group">
          <label htmlFor="weather-date">التاريخ</label>
          <input
            id="weather-date"
            type="date"
            value={date}
            onChange={(event) => onDateChange(event.target.value)}
          />
        </div>

        <div className="field-group">
          <label htmlFor="weather-day">اليوم</label>
          <select
            id="weather-day"
            value={day}
            onChange={(event) => onDayChange(event.target.value as DayId)}
          >
            {DAYS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group field-wide">
          <label htmlFor="weather-condition">حالة الطقس والأيقونة</label>
          <select
            id="weather-condition"
            value={condition}
            onChange={(event) =>
              onConditionChange(event.target.value as WeatherConditionId)
            }
          >
            {WEATHER_CONDITIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group field-wide">
          <div className="range-label-row">
            <label htmlFor="temperature-font-size">
              حجم أرقام درجات الحرارة
            </label>
            <output htmlFor="temperature-font-size">
              {temperatureFontSize}px
            </output>
          </div>
          <input
            id="temperature-font-size"
            className="temperature-size-range"
            type="range"
            min="34"
            max="50"
            step="1"
            value={temperatureFontSize}
            aria-valuetext={`${temperatureFontSize} بكسل`}
            onChange={(event) =>
              onTemperatureFontSizeChange(Number(event.target.value))
            }
          />
          <div className="range-scale" aria-hidden="true">
            <span>34px</span>
            <span>50px</span>
          </div>
        </div>

        <div className="field-group field-wide">
          <label htmlFor="weather-source">المصدر</label>
          <input
            id="weather-source"
            type="text"
            value={source}
            onChange={(event) => onSourceChange(event.target.value)}
          />
        </div>
      </div>

      <button
        type="button"
        className="button button-download"
        onClick={onExport}
        disabled={isExporting || !hasTemplateData}
      >
        {isExporting ? "جارٍ تجهيز الصورة..." : "تحميل النشرة PNG"}
      </button>

      {exportError && (
        <p className="export-error" role="alert">
          {exportError}
        </p>
      )}
      {exportSuccess && (
        <p className="export-success" role="status">
          {exportSuccess}
        </p>
      )}
    </aside>
  );
}
