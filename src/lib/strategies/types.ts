import { GeoJSONFeatureCollection, ParkingProperties } from "../storage";

export interface CitySyncStrategy {
  cityKey: string;
  cityName: string;
  fetchData(): Promise<GeoJSONFeatureCollection>;
  normalize(rawFeature: any): ParkingProperties;
}