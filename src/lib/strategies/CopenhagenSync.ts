// src/app/lib/strategies/CopenhagenSync.ts
import { CitySyncStrategy } from "./types";
import { GeoJSONFeatureCollection } from "../storage";

export class CopenhagenSync implements CitySyncStrategy {
  cityKey = "copenhagen";
  cityName = "København";

  // Base URL for the GeoJSON
  private baseUrl = "https://wfs-kbhkort.kk.dk/k101/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=k101:p_pladser&outputFormat=json&SRSNAME=EPSG:4326";

  // Storage key for the sync timestamp
  private TIMESTAMP_KEY = "copenhagen_last_sync";

  async fetchData(): Promise<GeoJSONFeatureCollection> {
    const lastSync = localStorage.getItem(this.TIMESTAMP_KEY);
    const now = Date.now();

    // Only force a network fetch if data is older than 24 hours
    const syncUrl = this.baseUrl;

    console.log(`[${this.cityName}] Fetching data from: ${syncUrl}`);

    const res = await fetch(syncUrl, {
      cache: "no-store", // Ensure we get fresh data from the server
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch Copenhagen data: ${res.statusText}`);
    }

    const data = await res.json();

    // Update the timestamp after a successful fetch
    localStorage.setItem(this.TIMESTAMP_KEY, now.toString());

    return {
      ...data,
      features: data.features.map((f: any) => ({
        ...f,
        properties: this.normalize(f.properties),
      })),
    };
  }

  normalize(props: any): any {
    // Mapping properties to the ParkCheck internal standard
    return {
      vejnavn: props.vejnavn,
      p_pladstype: props.p_type,
      p_antal: props.antal_pladser,
      betalingszone: props.p_ordning,
      vejside: props.vejside,
      p_type: props.p_type,
      source: "Københavns Kommune",
      lastUpdated: new Date().toISOString(),
    };
  }
}