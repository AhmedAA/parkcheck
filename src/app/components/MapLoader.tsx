"use client";

import dynamic from 'next/dynamic';
import type { Dispatch, SetStateAction } from 'react';

interface MapLoaderProps {
  position: { lat: number; lng: number; };
  setPosition: Dispatch<SetStateAction<{ lat: number; lng: number; }>>;
  isInteractive: boolean;
  coveragePolygons?: any[];
}

const DynamicMap = dynamic(() => import('./MapComponent'), {
  ssr: false,
  loading: () => (
    <div style={{ height: "100%", width: "100%", display: "grid", placeContent: "center", backgroundColor: "#e2e8f0" }}>
      <h2>Loading Map...</h2>
    </div>
  ),
});

const MapLoader = (props: MapLoaderProps) => {
  return <DynamicMap {...props} />;
};

export default MapLoader;