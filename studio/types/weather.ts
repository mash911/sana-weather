export type GovernorateId =
  | "damascus"
  | "rifDamascus"
  | "quneitra"
  | "daraa"
  | "sweida"
  | "homs"
  | "hama"
  | "latakia"
  | "tartous"
  | "aleppo"
  | "idlib"
  | "deirEzzor"
  | "raqqa"
  | "hasakah";

export interface GovernorateDefinition {
  id: GovernorateId;
  name: string;
  aliases: string[];
  asset: string;
}

export interface TemperatureValue {
  min: number;
  max: number;
}

export type WeatherValues = Partial<Record<GovernorateId, TemperatureValue>>;

export interface ParseResult {
  values: WeatherValues;
  detectedIds: GovernorateId[];
  missingIds: GovernorateId[];
  ignoredLines: string[];
}

export type DayId =
  | "saturday"
  | "sunday"
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday";

export interface DayOption {
  id: DayId;
  label: string;
  asset: string;
}

export type WeatherConditionId = "sunny" | "rainy" | "partlyCloudy";

export interface WeatherConditionOption {
  id: WeatherConditionId;
  label: string;
  asset: string;
}
