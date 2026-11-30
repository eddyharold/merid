import type { Direction, Indicator, ThemeId, Unit, ValueRange } from "./indicator";
import { TOTAL_CODE, toData360Id } from "./indicator";
import type { IndicatorId } from "./shared/brand";
import { IMF_WEO_DATABASE_ID, WDI_DATABASE_ID, WHO_GHO_DATABASE_ID } from "./source-databases";

const DEFAULT_WEIGHT = 0.5;
const HIGH_WEIGHT = 0.8;
const DEFAULT_MIN_COVERAGE = 100;
const ACCESS_THRESHOLDS = [50, 75, 90] as const;

type IndicatorDefinition = {
  id: string;
  databaseId?: string;
  themeId: ThemeId;
  direction: Direction;
  unit: Unit;
  decimals?: number;
  weight?: number;
  thresholds?: ReadonlyArray<number>;
  ageCode?: string;
  sexCode?: string;
  urbanisationCode?: string;
  hasUnboundedPercent?: boolean;
};

const PERCENT_RANGE = { min: 0, max: 100 } as const;

function resolveRange(definition: IndicatorDefinition): ValueRange | undefined {
  if (definition.unit !== "percent" || definition.hasUnboundedPercent) return undefined;

  return PERCENT_RANGE;
}

// Merid: `data360Id` holds the code the owning database knows the series by (the IMF DataMapper
// code for IMF_WEO), so the column name is historical.
function resolveSourceCode(databaseId: string, id: string): string {
  return databaseId === WDI_DATABASE_ID ? toData360Id(databaseId, id) : id;
}

function defineIndicator(definition: IndicatorDefinition): Indicator {
  const databaseId = definition.databaseId ?? WDI_DATABASE_ID;

  return {
    id: definition.id as IndicatorId,
    data360Id: resolveSourceCode(databaseId, definition.id),
    databaseId,
    themeId: definition.themeId,
    direction: definition.direction,
    unit: definition.unit,
    decimals: definition.decimals ?? 1,
    weight: definition.weight ?? DEFAULT_WEIGHT,
    thresholds: definition.thresholds ?? [],
    minCoverage: DEFAULT_MIN_COVERAGE,
    range: resolveRange(definition),
    ageCode: definition.ageCode ?? TOTAL_CODE,
    sexCode: definition.sexCode ?? TOTAL_CODE,
    urbanisationCode: definition.urbanisationCode ?? TOTAL_CODE,
    isActive: true,
  };
}

export const INDICATORS: ReadonlyArray<Indicator> = [
  defineIndicator({
    id: "SP.POP.TOTL",
    themeId: "population",
    direction: "neutral",
    unit: "count",
    decimals: 0,
  }),
  defineIndicator({
    id: "SP.URB.TOTL.IN.ZS",
    themeId: "population",
    direction: "neutral",
    unit: "percent",
    urbanisationCode: "URB",
  }),
  defineIndicator({
    id: "SP.POP.0014.TO.ZS",
    themeId: "population",
    direction: "neutral",
    unit: "percent",
    ageCode: "Y0T14",
  }),
  defineIndicator({
    id: "NY.GDP.PCAP.PP.CD",
    themeId: "income",
    direction: "higher_better",
    unit: "usd_ppp",
    decimals: 0,
    weight: HIGH_WEIGHT,
  }),
  defineIndicator({
    id: "NY.GDP.MKTP.KD.ZG",
    themeId: "income",
    direction: "higher_better",
    unit: "percent",
    hasUnboundedPercent: true,
  }),
  defineIndicator({
    id: "SI.POV.DDAY",
    themeId: "income",
    direction: "lower_better",
    unit: "percent",
    weight: HIGH_WEIGHT,
  }),
  defineIndicator({
    id: "SI.POV.GINI",
    themeId: "income",
    direction: "lower_better",
    unit: "index",
  }),
  defineIndicator({
    id: "FP.CPI.TOTL.ZG",
    themeId: "cost_of_living",
    direction: "neutral",
    unit: "percent",
    hasUnboundedPercent: true,
  }),
  defineIndicator({
    id: "SL.UEM.TOTL.ZS",
    themeId: "employment",
    direction: "lower_better",
    unit: "percent",
  }),
  defineIndicator({
    id: "SL.UEM.1524.ZS",
    themeId: "employment",
    direction: "lower_better",
    unit: "percent",
    ageCode: "Y15T24",
  }),
  defineIndicator({
    id: "SP.DYN.LE00.IN",
    themeId: "health",
    direction: "higher_better",
    unit: "years",
    weight: HIGH_WEIGHT,
  }),
  defineIndicator({
    id: "SH.DYN.MORT",
    themeId: "health",
    direction: "lower_better",
    unit: "per_1000",
    weight: HIGH_WEIGHT,
  }),
  defineIndicator({
    id: "SH.XPD.CHEX.PC.CD",
    themeId: "health",
    direction: "neutral",
    unit: "usd",
    decimals: 0,
  }),
  defineIndicator({
    id: "SE.PRM.CMPT.ZS",
    themeId: "education",
    direction: "higher_better",
    unit: "percent",
    thresholds: ACCESS_THRESHOLDS,
    hasUnboundedPercent: true,
  }),
  defineIndicator({
    id: "SE.ADT.LITR.ZS",
    themeId: "education",
    direction: "higher_better",
    unit: "percent",
    thresholds: ACCESS_THRESHOLDS,
  }),
  defineIndicator({
    id: "IT.NET.USER.ZS",
    themeId: "digital",
    direction: "higher_better",
    unit: "percent",
    thresholds: ACCESS_THRESHOLDS,
  }),
  defineIndicator({
    id: "IT.CEL.SETS.P2",
    themeId: "digital",
    direction: "neutral",
    unit: "per_100",
    decimals: 0,
  }),
  defineIndicator({
    id: "EG.ELC.ACCS.ZS",
    themeId: "energy",
    direction: "higher_better",
    unit: "percent",
    thresholds: ACCESS_THRESHOLDS,
    weight: HIGH_WEIGHT,
  }),
  defineIndicator({
    id: "EG.FEC.RNEW.ZS",
    themeId: "energy",
    direction: "higher_better",
    unit: "percent",
    thresholds: ACCESS_THRESHOLDS,
  }),
  defineIndicator({
    id: "EN.GHG.CO2.PC.CE.AR5",
    themeId: "environment",
    direction: "lower_better",
    unit: "tonnes_per_capita",
  }),
  defineIndicator({
    id: "EN.ATM.PM25.MC.M3",
    themeId: "environment",
    direction: "lower_better",
    unit: "ugm3",
  }),
  defineIndicator({
    id: "FX.OWN.TOTL.ZS",
    themeId: "money",
    direction: "higher_better",
    unit: "percent",
    thresholds: ACCESS_THRESHOLDS,
  }),
  defineIndicator({
    id: "FX.OWN.TOTL.FE.ZS",
    themeId: "money",
    direction: "higher_better",
    unit: "percent",
    thresholds: ACCESS_THRESHOLDS,
    sexCode: "F",
  }),
  // IMF series are neutral on purpose: no unambiguous favourable direction, and neutral
  // indicators stay out of the global rank (ADR-0013 keeps its 17 indicators).
  defineIndicator({
    id: "GGXWDG_NGDP",
    databaseId: IMF_WEO_DATABASE_ID,
    themeId: "money",
    direction: "neutral",
    unit: "percent",
    hasUnboundedPercent: true,
  }),
  defineIndicator({
    id: "GGXCNL_NGDP",
    databaseId: IMF_WEO_DATABASE_ID,
    themeId: "money",
    direction: "neutral",
    unit: "percent",
    hasUnboundedPercent: true,
  }),
  defineIndicator({
    id: "BCA_NGDPD",
    databaseId: IMF_WEO_DATABASE_ID,
    themeId: "money",
    direction: "neutral",
    unit: "percent",
    hasUnboundedPercent: true,
  }),
  defineIndicator({
    id: "UHC_INDEX_REPORTED",
    databaseId: WHO_GHO_DATABASE_ID,
    themeId: "health",
    direction: "higher_better",
    unit: "index",
  }),
  defineIndicator({
    id: "WHS4_100",
    databaseId: WHO_GHO_DATABASE_ID,
    themeId: "health",
    direction: "higher_better",
    unit: "percent",
  }),
  defineIndicator({
    id: "NCD_BMI_30A",
    databaseId: WHO_GHO_DATABASE_ID,
    themeId: "health",
    direction: "lower_better",
    unit: "percent",
    ageCode: "AGEGROUP_YEARS18-PLUS",
  }),
];
