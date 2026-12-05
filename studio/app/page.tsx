"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import WeatherInput from "@/components/WeatherInput";
import WeatherTable from "@/components/WeatherTable";
import WeatherTemplate from "@/components/WeatherTemplate";
import { DAY_ID_BY_JS_INDEX } from "@/lib/governorates";
import { parseWeatherBulletin } from "@/lib/weatherParser";
import type {
  DayId,
  ParseResult,
  WeatherConditionId,
  WeatherValues,
} from "@/types/weather";

const TEMPLATE_WIDTH = 1080;
const TEMPLATE_HEIGHT = 1350;

function todayAsInputValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return [year, month, day].join("-");
}

function dayFromDate(date: string): DayId {
  const parsedDate = new Date(date + "T12:00:00");
  return Number.isNaN(parsedDate.getTime())
    ? "saturday"
    : DAY_ID_BY_JS_INDEX[parsedDate.getDay()];
}

export default function Home() {
  const [rawText, setRawText] = useState("");
  const [date, setDate] = useState("");
  const [day, setDay] = useState<DayId>("saturday");
  const [condition, setCondition] =
    useState<WeatherConditionId>("partlyCloudy");
  const [source, setSource] = useState("الوكالة العربية السورية للأنباء");
  const [temperatureFontSize, setTemperatureFontSize] = useState(42);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [templateValues, setTemplateValues] = useState<WeatherValues>({});
  const [previewScale, setPreviewScale] = useState(0.58);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [exportSuccess, setExportSuccess] = useState("");

  const previewFrameRef = useRef<HTMLDivElement>(null);
  const templateRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const today = todayAsInputValue();
    setDate(today);
    setDay(dayFromDate(today));
  }, []);

  useEffect(() => {
    const frame = previewFrameRef.current;
    if (!frame) {
      return;
    }

    const updateScale = () => {
      const availableWidth = Math.max(frame.clientWidth - 32, 280);
      setPreviewScale(Math.min(0.72, availableWidth / TEMPLATE_WIDTH));
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const handleDateChange = (nextDate: string) => {
    setDate(nextDate);
    setDay(dayFromDate(nextDate));
  };

  const handleAnalyze = () => {
    setParseResult(parseWeatherBulletin(rawText));
    setExportError("");
  };

  const handleFillTemplate = () => {
    if (!parseResult) {
      return;
    }
    setTemplateValues(parseResult.values);
    setExportError("");
  };

  const handleExport = useCallback(async () => {
    const node = templateRef.current;
    if (!node) {
      return;
    }

    setIsExporting(true);
    setExportError("");
    setExportSuccess("");

    try {
      await document.fonts.ready;
      const images = Array.from(node.querySelectorAll("img"));
      await Promise.all(
        images.map(async (image) => {
          if (!image.complete) {
            await new Promise<void>((resolve, reject) => {
              image.addEventListener("load", () => resolve(), { once: true });
              image.addEventListener("error", () => reject(), { once: true });
            });
          }
          if (image.decode) {
            await image.decode().catch(() => undefined);
          }
        }),
      );

      const { toBlob } = await import("html-to-image");
      const imageBlob = await toBlob(node, {
        width: TEMPLATE_WIDTH,
        height: TEMPLATE_HEIGHT,
        canvasWidth: TEMPLATE_WIDTH,
        canvasHeight: TEMPLATE_HEIGHT,
        pixelRatio: 1,
        cacheBust: true,
        backgroundColor: "#214c8c",
      });

      if (!imageBlob) {
        throw new Error("PNG generation returned no data");
      }

      const exportedImage = await createImageBitmap(imageBlob);
      const hasCorrectSize =
        exportedImage.width === TEMPLATE_WIDTH &&
        exportedImage.height === TEMPLATE_HEIGHT;
      exportedImage.close();
      if (!hasCorrectSize) {
        throw new Error("PNG generation returned the wrong dimensions");
      }

      const downloadLink = document.createElement("a");
      downloadLink.download = "sana-weather-" + date + ".png";
      const imageUrl = URL.createObjectURL(imageBlob);
      downloadLink.href = imageUrl;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.setTimeout(() => URL.revokeObjectURL(imageUrl), 1000);
      setExportSuccess("تم تجهيز الصورة وتحميلها بحجم 1080 × 1350 px.");
    } catch {
      setExportError("تعذّر تجهيز الصورة. أعد المحاولة بعد اكتمال ظهور المعاينة.");
    } finally {
      setIsExporting(false);
    }
  }, [date]);

  return (
    <main className="app-shell">
      <div className="sidebar-column">
        <WeatherInput
          rawText={rawText}
          date={date}
          day={day}
          condition={condition}
          source={source}
          temperatureFontSize={temperatureFontSize}
          parseResult={parseResult}
          hasTemplateData={Object.keys(templateValues).length > 0}
          isExporting={isExporting}
          exportError={exportError}
          exportSuccess={exportSuccess}
          onRawTextChange={setRawText}
          onDateChange={handleDateChange}
          onDayChange={setDay}
          onConditionChange={setCondition}
          onSourceChange={setSource}
          onTemperatureFontSizeChange={setTemperatureFontSize}
          onAnalyze={handleAnalyze}
          onFillTemplate={handleFillTemplate}
          onExport={handleExport}
        />

        {parseResult && <WeatherTable result={parseResult} />}
      </div>

      <section className="preview-panel" aria-labelledby="preview-title">
        <div className="preview-toolbar">
          <div>
            <p className="eyebrow">المعاينة المباشرة</p>
            <h2 id="preview-title">قالب النشرة</h2>
          </div>
          <span>1080 × 1350 px</span>
        </div>

        <div className="preview-frame" ref={previewFrameRef}>
          <div
            className="preview-sized-box"
            style={{
              width: TEMPLATE_WIDTH * previewScale,
              height: TEMPLATE_HEIGHT * previewScale,
            }}
          >
            <div
              className="preview-transform"
              style={{
                transform: "scale(" + previewScale + ")",
              }}
            >
              <WeatherTemplate
                ref={templateRef}
                values={templateValues}
                date={date}
                day={day}
                condition={condition}
                source={source}
                temperatureFontSize={temperatureFontSize}
              />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
