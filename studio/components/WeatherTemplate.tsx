"use client";

import { forwardRef, type CSSProperties } from "react";
import {
  DAY_BY_ID,
  FIRST_TEMPLATE_ROW,
  GOVERNORATE_BY_ID,
  SECOND_TEMPLATE_ROW,
  WEATHER_CONDITIONS,
} from "@/lib/governorates";
import type {
  DayId,
  GovernorateId,
  WeatherConditionId,
  WeatherValues,
} from "@/types/weather";

interface WeatherTemplateProps {
  values: WeatherValues;
  date: string;
  day: DayId;
  condition: WeatherConditionId;
  source: string;
  temperatureFontSize: number;
}

function formatDate(date: string) {
  if (!date) {
    return "";
  }
  const [year, month, day] = date.split("-");
  return [year, month, day].join(" . ");
}

function TemperatureCell({
  id,
  values,
  showName = false,
}: {
  id: GovernorateId;
  values: WeatherValues;
  showName?: boolean;
}) {
  const value = values[id];

  return (
    <div className="template-temperature-cell">
      {showName && (
        <span className="template-extra-name">
          <img
            src={GOVERNORATE_BY_ID[id].asset}
            alt={GOVERNORATE_BY_ID[id].name}
            draggable={false}
          />
        </span>
      )}
      {value && (
        <>
          <span
            className="template-temperature template-temperature-max"
            aria-label={`${value.max} درجة مئوية`}
          >
            <span className="template-temperature-value" aria-hidden="true">
              {value.max}
              <sup />
            </span>
          </span>
          <span
            className="template-temperature template-temperature-min"
            aria-label={`${value.min} درجة مئوية`}
          >
            <span className="template-temperature-value" aria-hidden="true">
              {value.min}
              <sup />
            </span>
          </span>
        </>
      )}
    </div>
  );
}

const WeatherTemplate = forwardRef<HTMLDivElement, WeatherTemplateProps>(
  function WeatherTemplate(
    { values, date, day, condition, source, temperatureFontSize },
    ref,
  ) {
    const dayOption = DAY_BY_ID[day];
    const conditionOption =
      WEATHER_CONDITIONS.find((item) => item.id === condition) ??
      WEATHER_CONDITIONS[0];
    const isDefaultSource = source === "الوكالة العربية السورية للأنباء";

    return (
      <div
        ref={ref}
        className="weather-template"
        dir="rtl"
        aria-label="معاينة نشرة الطقس"
        style={
          {
            "--temperature-font-size": `${temperatureFontSize}px`,
            "--temperature-degree-size": `${Math.max(
              4,
              Math.round(temperatureFontSize * 0.19),
            )}px`,
            "--temperature-number-offset": `${Math.max(
              1,
              Math.round(temperatureFontSize * 0.1),
            )}px`,
          } as CSSProperties
        }
      >
        <img
          className="template-background"
          src="/assets/weather-template-base.png"
          alt=""
          aria-hidden="true"
          draggable={false}
        />

        <div className="template-meta-cover" aria-hidden="true" />

        <div className="template-date" dir="ltr">
          {formatDate(date)}
        </div>

        <div className="template-weather-icon">
          <img
            src={conditionOption.asset}
            alt={conditionOption.label}
            draggable={false}
          />
        </div>

        <div className="template-day">
          <img src={dayOption.asset} alt={dayOption.label} draggable={false} />
        </div>

        <div className="template-row template-row-first" dir="ltr">
          {FIRST_TEMPLATE_ROW.map((id) => (
            <TemperatureCell
              key={id}
              id={id}
              values={values}
              showName={id === "damascus"}
            />
          ))}
        </div>

        <div className="template-row template-row-second" dir="ltr">
          {SECOND_TEMPLATE_ROW.map((id) => (
            <TemperatureCell key={id} id={id} values={values} />
          ))}
        </div>

        <div className="template-source-cover" aria-hidden="true" />
        <div className="template-source">
          {isDefaultSource ? (
            <img
              src="/assets/brand/source.png"
              alt="الوكالة العربية السورية للأنباء"
              draggable={false}
            />
          ) : (
            <span>{source}</span>
          )}
        </div>
      </div>
    );
  },
);

export default WeatherTemplate;
