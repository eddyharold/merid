import type {
  AreaRepository,
  BordersSource,
  CountrySource,
  ReferenceData,
  ReferenceDataSource,
} from "@merid/application";

export class ApiReferenceDataSource implements ReferenceDataSource {
  constructor(
    private readonly countries: CountrySource,
    private readonly borders: BordersSource,
  ) {}

  async load(): Promise<ReferenceData> {
    const [areas, landBorders] = await Promise.all([
      this.countries.fetchAreas(),
      this.borders.fetchBorders(),
    ]);

    return { areas, landBorders };
  }
}

export class DatabaseReferenceDataSource implements ReferenceDataSource {
  private cached: Promise<ReferenceData> | undefined;

  constructor(private readonly areas: AreaRepository) {}

  load(): Promise<ReferenceData> {
    this.cached ??= this.read();

    return this.cached;
  }

  private async read(): Promise<ReferenceData> {
    const [areas, landBorders] = await Promise.all([
      this.areas.findAll(),
      this.areas.findLandBorders(),
    ]);

    return { areas, landBorders };
  }
}
