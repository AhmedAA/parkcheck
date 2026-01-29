"use client";

import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents, Circle, Polygon } from 'react-leaflet';
import L from 'leaflet';
import type { Dispatch, SetStateAction } from 'react';

// This handles the subfolder prefix for GitHub Pages dynamically
const getCorrectPath = (path: string) => {
  // In production, Next.js doesn't automatically prepend basePath to strings in JS
  const prefix = process.env.NODE_ENV === 'production' ? '/parkcheck' : '';
  return `${prefix}${path}`;
};

const DefaultIcon = L.icon({
  iconUrl: getCorrectPath('/images/marker-icon.png'),
  shadowUrl: getCorrectPath('/images/marker-shadow.png'),
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

interface Position { lat: number; lng: number; }

function ChangeView({ center }: { center: Position; }) {
  const map = useMap();
  map.panTo(center);
  React.useEffect(() => {
    const timer = setTimeout(() => map.invalidateSize(), 100);
    return () => clearTimeout(timer);
  }, [map]);
  return null;
}

function MapInteractionController({ isInteractive }: { isInteractive: boolean }) {
  const map = useMap();
  React.useEffect(() => {
    if (isInteractive) {
      map.dragging.enable();
      map.scrollWheelZoom.enable();
      map.touchZoom.enable();
      map.doubleClickZoom.enable();
    } else {
      map.dragging.disable();
      map.scrollWheelZoom.disable();
      map.touchZoom.disable();
      map.doubleClickZoom.disable();
    }
  }, [isInteractive, map]);

  return null;
}

interface MapComponentProps {
  position: Position;
  setPosition: Dispatch<SetStateAction<Position>>;
  isInteractive: boolean;
  coveragePolygons?: any[];
}

const MapComponent: React.FC<MapComponentProps> = ({ position, setPosition, isInteractive, coveragePolygons }) => {
  function ClickEventHandler() {
    useMapEvents({
      click(e) {
        setPosition({ lat: e.latlng.lat, lng: e.latlng.lng });
      },
    });
    return null;
  }

  const mapPosition = new L.LatLng(position.lat, position.lng);

  // Prepare mask positions
  // Outer shell covers the whole world, subsequent arrays are holes (the covered areas)
  const maskPositions = React.useMemo(() => {
    if (!coveragePolygons || coveragePolygons.length === 0) return null;

    const outerBounds: L.LatLngTuple[] = [
      [90, -180],
      [90, 180],
      [-90, 180],
      [-90, -180]
    ];

    const holes: L.LatLngTuple[][] = coveragePolygons.map(poly => {
      if (poly.type === 'Polygon') {
        // For the main mask, we ONLY punch out the outer ring.
        // This makes the entire city 'Clear'.
        // Any holes (enclaves) will be re-filled by the "patches" layer.
        return (poly.coordinates[0] as [number, number][]).map(coord => [coord[1], coord[0]] as L.LatLngTuple);
      }
      return [];
    }).filter(h => h.length > 0);

    return [outerBounds, ...holes];
  }, [coveragePolygons]);

  // Patches: Inner rings of polygons (enclaves like Frederiksberg)
  // These need to be rendered as SOLID dimmed polygons to "fill back in" the holes we punched out.
  const patchPositions = React.useMemo(() => {
    if (!coveragePolygons || coveragePolygons.length === 0) return [];

    return coveragePolygons.flatMap(poly => {
      if (poly.type === 'Polygon' && poly.coordinates.length > 1) {
        // Rings starting from index 1 are holes (enclaves)
        // We map them to standard LatLng polygons so they can be rendered as solid "patch" polygons.
        return poly.coordinates.slice(1).map((ring: [number, number][]) =>
          ring.map(coord => [coord[1], coord[0]] as L.LatLngTuple)
        );
      }
      return [];
    });
  }, [coveragePolygons]);

  return (
    <MapContainer center={mapPosition} zoom={13} style={{ height: '100%', width: '100%' }}>
      <MapInteractionController isInteractive={isInteractive} />
      <ChangeView center={position} />
      <ClickEventHandler />
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' />

      {/* Coverage Mask */}
      {maskPositions && (
        <React.Fragment>
          {/* Main Mask - Dims everything outside coverage */}
          <Polygon
            positions={maskPositions}
            pathOptions={{
              color: 'transparent',
              fillColor: '#000000',
              fillOpacity: 0.35,
              interactive: false
            }}
          />

          {/* Patch Layer - Re-dims holes (enclaves) */}
          {patchPositions?.map((holePoly, idx) => (
            <Polygon
              key={`patch-${idx}`}
              positions={holePoly}
              pathOptions={{
                color: 'transparent',
                fillColor: '#000000',
                fillOpacity: 0.35,
                interactive: false
              }}
            />
          ))}

          {/* Outline for the coverage area to make it pop */}
          {coveragePolygons?.map((poly, idx) => (
            <Polygon
              key={idx}
              positions={(poly.coordinates[0] as [number, number][]).map(c => [c[1], c[0]] as L.LatLngTuple)}
              pathOptions={{
                color: 'royalblue',
                weight: 2,
                fillOpacity: 0,
                interactive: false
              }}
            />
          ))}
        </React.Fragment>
      )}

      <Marker draggable={false} position={mapPosition}>
        <Popup>Pin Position: {mapPosition.lat.toFixed(4)}, {mapPosition.lng.toFixed(4)}</Popup>
      </Marker>
      <Circle
        center={mapPosition}
        radius={5}
        pathOptions={{ color: 'royalblue', fillColor: 'royalblue', fillOpacity: 0.1, weight: 1 }}
      />
    </MapContainer>
  );
};

export default MapComponent;