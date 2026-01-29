import { saveGeoJSON } from "./storage";
import { CopenhagenSync } from "./strategies/CopenhagenSync";
import { CitySyncStrategy } from "./strategies/types";

const STRATEGIES: Record<string, CitySyncStrategy> = {
  copenhagen: new CopenhagenSync(),
};

export const getAvailableCities = () => 
  Object.values(STRATEGIES).map(s => ({ key: s.cityKey, name: s.cityName }));

/**
 * Orchestrates the sync process.
 * The strategy itself now handles the URL timestamps and fetch logic.
 */
export async function syncCity(cityKey: string) {
  const strategy = STRATEGIES[cityKey];
  if (!strategy) throw new Error(`Strategy for ${cityKey} not found`);

  try {
    const normalizedData = await strategy.fetchData();
    await saveGeoJSON(cityKey, normalizedData);
    return normalizedData;
  } catch (error) {
    console.error(`[DataSync] Error syncing ${cityKey}:`, error);
    throw error;
  }
}