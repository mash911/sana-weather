import { GOVERNORATES } from "@/lib/governorates";
import type { ParseResult } from "@/types/weather";

interface WeatherTableProps {
  result: ParseResult;
}

export default function WeatherTable({ result }: WeatherTableProps) {
  return (
    <section className="results-card" aria-labelledby="analysis-title">
      <div className="results-heading">
        <div>
          <p className="eyebrow">نتيجة التحليل</p>
          <h2 id="analysis-title">القيم المستخرجة</h2>
        </div>
        <span className="result-count">
          {result.detectedIds.length} / {GOVERNORATES.length}
        </span>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">المحافظة</th>
              <th scope="col">الصغرى</th>
              <th scope="col">العظمى</th>
              <th scope="col">الحالة</th>
            </tr>
          </thead>
          <tbody>
            {GOVERNORATES.map((governorate) => {
              const value = result.values[governorate.id];
              return (
                <tr key={governorate.id} className={value ? "" : "missing-row"}>
                  <th scope="row">{governorate.name}</th>
                  <td>{value?.min ?? "—"}</td>
                  <td>{value?.max ?? "—"}</td>
                  <td>
                    <span
                      className={value ? "status status-found" : "status status-missing"}
                    >
                      {value ? "تم التعرف" : "ناقصة"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {!!result.ignoredLines.length && (
        <p className="ignored-note">
          تم تجاهل {result.ignoredLines.length} سطرًا لا يحتوي على محافظة ودرجتين
          واضحتين.
        </p>
      )}
    </section>
  );
}
