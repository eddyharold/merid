export type SourceDatabase = {
  id: string;
  name: string;
  license: string;
  url: string;
};

export const SOURCE_DATABASES: ReadonlyArray<SourceDatabase> = [
  {
    id: "WB_WDI",
    name: "World Development Indicators",
    license: "CC BY 4.0",
    url: "https://datatopics.worldbank.org/world-development-indicators/",
  },
];
