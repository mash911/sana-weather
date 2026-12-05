import type {
  DayId,
  DayOption,
  GovernorateDefinition,
  GovernorateId,
  WeatherConditionOption,
} from "@/types/weather";

export const GOVERNORATES: GovernorateDefinition[] = [
  {
    id: "damascus",
    name: "دمشق",
    aliases: ["دمشق"],
    asset: "/assets/governorates/damascus.png",
  },
  {
    id: "rifDamascus",
    name: "ريف دمشق",
    aliases: ["ريف دمشق", "ريف دمشق (القلمون)", "القلمون"],
    asset: "/assets/governorates/rif-damascus.png",
  },
  {
    id: "quneitra",
    name: "القنيطرة",
    aliases: ["القنيطرة"],
    asset: "/assets/governorates/quneitra.png",
  },
  {
    id: "daraa",
    name: "درعا",
    aliases: ["درعا"],
    asset: "/assets/governorates/daraa.png",
  },
  {
    id: "sweida",
    name: "السويداء",
    aliases: ["السويداء"],
    asset: "/assets/governorates/sweida.png",
  },
  {
    id: "homs",
    name: "حمص",
    aliases: ["حمص"],
    asset: "/assets/governorates/homs.png",
  },
  {
    id: "hama",
    name: "حماة",
    aliases: ["حماة"],
    asset: "/assets/governorates/hama.png",
  },
  {
    id: "latakia",
    name: "اللاذقية",
    aliases: ["اللاذقية", "اللاذقيه"],
    asset: "/assets/governorates/latakia.png",
  },
  {
    id: "tartous",
    name: "طرطوس",
    aliases: ["طرطوس"],
    asset: "/assets/governorates/tartous.png",
  },
  {
    id: "aleppo",
    name: "حلب",
    aliases: ["حلب"],
    asset: "/assets/governorates/aleppo.png",
  },
  {
    id: "idlib",
    name: "إدلب",
    aliases: ["إدلب", "ادلب"],
    asset: "/assets/governorates/idlib.png",
  },
  {
    id: "deirEzzor",
    name: "دير الزور",
    aliases: ["دير الزور", "ديرالزور"],
    asset: "/assets/governorates/deir-ezzor.png",
  },
  {
    id: "raqqa",
    name: "الرقة",
    aliases: ["الرقة", "الرقه"],
    asset: "/assets/governorates/raqqa.png",
  },
  {
    id: "hasakah",
    name: "الحسكة",
    aliases: ["الحسكة", "الحسكه"],
    asset: "/assets/governorates/hasakah.png",
  },
];

export const GOVERNORATE_BY_ID = Object.fromEntries(
  GOVERNORATES.map((governorate) => [governorate.id, governorate]),
) as Record<GovernorateId, GovernorateDefinition>;

// ترتيب الخانات من اليسار إلى اليمين كما يظهر في القالب المرفق.
export const FIRST_TEMPLATE_ROW: GovernorateId[] = [
  "tartous",
  "latakia",
  "homs",
  "hama",
  "idlib",
  "rifDamascus",
  "damascus",
];

export const SECOND_TEMPLATE_ROW: GovernorateId[] = [
  "quneitra",
  "sweida",
  "daraa",
  "hasakah",
  "raqqa",
  "deirEzzor",
  "aleppo",
];

export const DAYS: DayOption[] = [
  { id: "saturday", label: "السبت", asset: "/assets/day-saturday.png" },
  { id: "sunday", label: "الأحد", asset: "/assets/day-sunday.png" },
  { id: "monday", label: "الإثنين", asset: "/assets/day-monday.png" },
  { id: "tuesday", label: "الثلاثاء", asset: "/assets/day-tuesday.png" },
  { id: "wednesday", label: "الأربعاء", asset: "/assets/day-wednesday.png" },
  { id: "thursday", label: "الخميس", asset: "/assets/day-thursday.png" },
  { id: "friday", label: "الجمعة", asset: "/assets/day-friday.png" },
];

export const DAY_BY_ID = Object.fromEntries(
  DAYS.map((day) => [day.id, day]),
) as Record<DayId, DayOption>;

export const DAY_ID_BY_JS_INDEX: DayId[] = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

export const WEATHER_CONDITIONS: WeatherConditionOption[] = [
  { id: "sunny", label: "مشمس", asset: "/assets/weather-sunny.png" },
  {
    id: "partlyCloudy",
    label: "غائم جزئي",
    asset: "/assets/weather-partly-cloudy.png",
  },
  { id: "rainy", label: "ماطر", asset: "/assets/weather-rainy.png" },
];
