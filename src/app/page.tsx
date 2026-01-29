"use client";

import React, { useState, useEffect, useCallback } from 'react';
import NextImage from 'next/image';
import MapLoader from './components/MapLoader';
import ResultModal from './components/ResultModal';
import SettingsModal from './components/SettingsModal'; // New Component
import UnifiedHeader from './components/UnifiedHeader';
import { useParkingLookup, type LookupResult } from '../hooks/useParkingLookup';
import { getAvailableCities, syncCity } from '../lib/dataSync'; // Updated for Strategy Pattern
import { COPENHAGEN_POLYGONS } from '../lib/data/cityBoundaries';
import styles from './Page.module.css';
import ParkcheckLogo from '../../public/icons/Parkcheck_Logo.svg';

interface Position { lat: number; lng: number; }
interface SearchResult { x: number; y: number; label: string; }

const COPENHAGEN_CENTER: Position = { lat: 55.6761, lng: 12.5683 };

export default function Home() {
  const [isSyncing, setIsSyncing] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [result, setResult] = useState<LookupResult | null>(null);
  const [position, setPosition] = useState<Position>(COPENHAGEN_CENTER);
  const { isLoading, lookup } = useParkingLookup();

  /**
   * Loads the data for selected cities. 
   * Used on mount and after settings are saved.
   */
  const performDataSync = useCallback(async () => {
    const saved = localStorage.getItem("selectedCities");

    if (!saved) {
      setIsSyncing(false);
      setIsSettingsOpen(true);
      return;
    }

    const selectedKeys: string[] = JSON.parse(saved);
    const minimumDisplayTime = new Promise(resolve => setTimeout(resolve, 1500));

    try {
      const syncTasks = selectedKeys.map(key => syncCity(key));
      await Promise.all([...syncTasks, minimumDisplayTime]);
    } catch (error) {
      console.error("Sync failed, falling back to offline data:", error);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    performDataSync();

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (location) => {
          setPosition({
            lat: location.coords.latitude,
            lng: location.coords.longitude
          });
        },
        (error) => {
          console.warn(`Geolocation error: ${error.message}`);
        }
      );
    }
  }, [performDataSync]);

  const handleSearchResult = (searchResult: SearchResult) => {
    setPosition({ lat: searchResult.y, lng: searchResult.x });
  };

  const handleCloseModal = () => {
    setResult(null);
  };

  if (isSyncing) {
    return (
      <div className={styles.splashScreen}>
        <div className={styles.splashContent}>
          <div className={styles.pulseCircle}></div>
          <div className={styles.splashForeground}>
            <NextImage src={ParkcheckLogo} alt="Parkcheck Logo" width={128} height={128} priority />
            <p className={styles.splashText}>Parkcheck</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.appContainer}>
      <UnifiedHeader
        isLoading={isLoading}
        onLookupClick={() => lookup(position, setResult)}
        onSearchResult={handleSearchResult}
        // Assuming UnifiedHeader can accept a settings trigger:
        onSettingsClick={() => setIsSettingsOpen(true)}
      />

      <main className={styles.mainContent}>
        <MapLoader
          position={position}
          setPosition={setPosition}
          isInteractive={!result && !isSettingsOpen}
          coveragePolygons={COPENHAGEN_POLYGONS}
        />
      </main>

      {/* Settings Modal - Modular City Selection & DB Clearing */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSyncComplete={performDataSync}
      />

      {result && (
        <ResultModal
          status={result.status}
          data={result.data}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
}