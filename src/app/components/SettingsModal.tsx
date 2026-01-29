"use client";

import React, { useState, useEffect, useRef } from "react";
import { getAvailableCities, syncCity } from "../../lib/dataSync";
import { clearAllData } from "../../lib/storage";
import styles from "./SettingsModal.module.css";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSyncComplete: () => void;
}

export default function SettingsModal({ isOpen, onClose, onSyncComplete }: SettingsModalProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  
  const cities = getAvailableCities();

  // Load preferences from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("selectedCities");
    if (saved) setSelected(JSON.parse(saved));
  }, [isOpen]);

  // Handle click outside to dismiss
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
      onClose();
    }
  };

  const handleToggle = (key: string) => {
    setSelected(prev => 
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const handleSync = async () => {
    setIsProcessing(true);
    localStorage.setItem("selectedCities", JSON.stringify(selected));
    
    try {
      for (const cityKey of selected) {
        await syncCity(cityKey);
      }
      onSyncComplete();
      onClose();
    } catch (error) {
      alert("Fejl under synkronisering. Tjek din internetforbindelse.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClearData = async () => {
    if (confirm("Vil du slette alle gemte parkeringsdata og nulstille indstillinger?")) {
      await clearAllData();
      localStorage.removeItem("selectedCities");
      setSelected([]);
      onSyncComplete(); // Refresh main state to empty
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.backdrop} onClick={handleBackdropClick}>
      <div className={styles.modal} ref={modalRef}>
        <div className={styles.header}>
          <h2 className={styles.title}>Indstillinger</h2>
          <button className={styles.closeX} onClick={onClose}>&times;</button>
        </div>
        
        <div className={styles.content}>
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>Vælg Byer</h3>
            <p className={styles.description}>Vælg de byer du ønsker at have adgang til offline.</p>
            <div className={styles.cityList}>
              {cities.map(city => (
                <label key={city.key} className={styles.cityItem}>
                  <input 
                    type="checkbox" 
                    checked={selected.includes(city.key)} 
                    onChange={() => handleToggle(city.key)}
                    className={styles.checkbox}
                  />
                  <span className={styles.cityName}>{city.name}</span>
                </label>
              ))}
            </div>
          </section>

          <div className={styles.actions}>
            <button 
              onClick={handleSync}
              disabled={isProcessing || selected.length === 0}
              className={styles.primaryButton}
            >
              {isProcessing ? "Synkroniserer..." : "Gem og Synkroniser"}
            </button>
            
            <button 
              onClick={handleClearData}
              className={styles.dangerButton}
            >
              Slet alt lokal data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}