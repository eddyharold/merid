export const WDI_DATABASE_ID = "WB_WDI";
export const IMF_WEO_DATABASE_ID = "IMF_WEO";
export const WHO_GHO_DATABASE_ID = "WHO_GHO";

export type SourceDatabase = {
  id: string;
  name: string;
  license: string;
  url: string;
};

export const SOURCE_DATABASES: ReadonlyArray<SourceDatabase> = [
  {
    id: WDI_DATABASE_ID,
    name: "World Development Indicators",
    license: "CC BY 4.0",
    url: "https://datatopics.worldbank.org/world-development-indicators/",
  },
  {
    id: IMF_WEO_DATABASE_ID,
    name: "World Economic Outlook (IMF DataMapper)",
    license: "IMF terms of use, attribution required",
    url: "https://www.imf.org/external/datamapper",
  },
  {
    id: WHO_GHO_DATABASE_ID,
    name: "Global Health Observatory (WHO)",
    license: "CC BY-NC-SA 3.0 IGO",
    url: "https://www.who.int/data/gho",
  },
];
