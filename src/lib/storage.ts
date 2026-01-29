import { openDB, DBSchema } from 'idb';

interface GeoJSONPoint {
  type: "Point";
  coordinates: [number, number];
}

interface GeoJSONLineString {
  type: "LineString";
  coordinates: [number, number][];
}

interface GeoJSONMultiLineString {
  type: "MultiLineString";
  coordinates: [number, number][][];
}

export interface ParkingProperties {
  vejnavn?: string;
  p_pladstype?: string;
  p_antal?: number;
  betalingszone?: string;
  vejside?: string;
  p_type?: string;
  source?: string;       // Tracks which city/strategy provided the data
  lastUpdated?: string; // ISO timestamp from the strategy
  [key: string]: any;   // Flexible index for future city-specific fields
}

export interface GeoJSONFeature {
  type: "Feature";
  properties: ParkingProperties;
  geometry: GeoJSONPoint | GeoJSONLineString | GeoJSONMultiLineString | null;
}

export interface GeoJSONFeatureCollection {
  type: "FeatureCollection";
  features: GeoJSONFeature[];
}

// --- Database Schema ---
interface ParkcheckDB extends DBSchema {
  'geojson-store': {
    key: string; // The city identifier (e.g., 'copenhagen')
    value: GeoJSONFeatureCollection;
  };
}

const DB_NAME = 'Parkcheck-DB';
const STORE_NAME = 'geojson-store';

/**
 * Initializes the IndexedDB.
 */
async function initDB() {
  return await openDB<ParkcheckDB>(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    },
  });
}

// --- Modular Export Functions ---

/**
 * Loads GeoJSON for a specific city.
 * @param cityKey The unique key for the city (e.g., 'copenhagen')
 */
export const loadGeoJSON = async (cityKey: string): Promise<GeoJSONFeatureCollection> => {
  const db = await initDB();
  const storedData = await db.get(STORE_NAME, cityKey);

  return storedData || {
    type: "FeatureCollection",
    features: [],
  };
};

/**
 * Saves GeoJSON for a specific city.
 * @param cityKey The unique key for the city
 * @param geoJsonData The normalized FeatureCollection
 */
export const saveGeoJSON = async (cityKey: string, geoJsonData: GeoJSONFeatureCollection): Promise<void> => {
  const db = await initDB();
  await db.put(STORE_NAME, geoJsonData, cityKey);
};

/**
 * Clears data for a specific city only.
 */
export const clearCityData = async (cityKey: string): Promise<void> => {
  const db = await initDB();
  await db.delete(STORE_NAME, cityKey);
};

/**
 * Clears the entire object store.
 * Useful for the "Reset App" button in settings.
 */
export const clearAllData = async (): Promise<void> => {
  const db = await initDB();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  await tx.objectStore(STORE_NAME).clear();
  await tx.done;
};