"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import styles from './UnifiedHeader.module.css';
import ParkcheckLogo from '../../../public/icons/Parkcheck_Logo.svg';

interface SearchResult { x: number; y: number; label: string; }
interface GeosearchProvider {
  search(options: { query: string }): Promise<SearchResult[]>;
}

interface HeaderProps {
  isLoading: boolean;
  onLookupClick: () => void;
  onSearchResult: (result: SearchResult) => void;
  onSettingsClick: () => void;
}

const UnifiedHeader: React.FC<HeaderProps> = ({
  isLoading,
  onLookupClick,
  onSearchResult,
  onSettingsClick // Destructure prop
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [provider, setProvider] = useState<GeosearchProvider | null>(null);

  useEffect(() => {
    const initializeProvider = async () => {
      const { OpenStreetMapProvider } = await import('leaflet-geosearch');
      setProvider(new OpenStreetMapProvider());
    };

    initializeProvider();
  }, []);

  useEffect(() => {
    if (!searchTerm || !provider) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      const searchResults = await provider.search({ query: searchTerm });
      setResults(searchResults as SearchResult[]);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm, provider]);

  const handleSelectResult = (result: SearchResult) => {
    onSearchResult(result);
    setSearchTerm('');
    setResults([]);
  };

  return (
    <header className={styles.header}>
      <div className={styles.logoArea}>
        <Image src={ParkcheckLogo} alt="Parkcheck Logo" width={28} height={28} />
        <span>Parkcheck</span>
      </div>

      <div className={styles.controlsArea}>
        <input
          type="text"
          placeholder="Søg på en vej..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className={styles.searchInput}
        />
        <button
          onClick={onLookupClick}
          disabled={isLoading}
          className={styles.checkButton}
        >
          {isLoading ? "Søger..." : "Tjek"}
        </button>
        {results.length > 0 && (
          <ul className={styles.searchResults}>
            {results.map((result, index) => (
              <li
                key={index}
                onClick={() => handleSelectResult(result)}
                className={styles.searchItem}
              >
                {result.label}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Settings Gear Button */}
      <button
        className={styles.settingsButton}
        onClick={onSettingsClick}
        aria-label="Indstillinger"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={styles.gearIcon}
        >
          <path d="M12.22 2h-.44a2 2 0 0 0-2 2 2 2 0 0 1-2 2 2 2 0 0 0-2 2v.44a2 2 0 0 0 2 2 2 2 0 0 1 2 2 2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2 2 2 0 0 1 2-2 2 2 0 0 0 2-2v-.44a2 2 0 0 0-2-2 2 2 0 0 1-2-2 2 2 0 0 0-2-2z" />
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      </button>
    </header>
  );
};

export default UnifiedHeader;