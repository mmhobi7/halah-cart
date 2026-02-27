"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";

// Types
export interface Code {
  id: number;
  lat: number;
  lng: number;
  address: string;
  code: string;
  note: string | null;
  created_at: string;
}

export interface CodeInput {
  lat: number;
  lng: number;
  address: string;
  code: string;
  note: string;
}

export interface HalalCart {
  id: string;
  lat: number;
  lng: number;
  name: string;
  specialty: string;
}

export interface RandomGateCode {
  id: string;
  lat: number;
  lng: number;
  address: string;
  code: string;
  type: 'gate' | 'door' | 'lobby' | 'elevator';
}

// Default center
export const DEFAULT_CENTER: L.LatLngExpression = [40.7128, -74.006]; // NYC
export const DEFAULT_ZOOM = 13;

// Custom marker icon
export const createMarkerIcon = (isNew: boolean = false) => {
  return L.divIcon({
    className: "custom-marker",
    html: `<div class="w-8 h-8 rounded-full ${isNew ? "bg-green-500" : "bg-blue-500"} border-4 border-white shadow-lg flex items-center justify-center">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-white" viewBox="0 0 20 20" fill="currentColor">
        <path fill-rule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clip-rule="evenodd" />
      </svg>
    </div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32],
  });
};

// Halal cart marker icon (orange food cart)
export const createHalalCartIcon = () => {
  return L.divIcon({
    className: "halal-cart-marker",
    html: `<div class="w-9 h-9 rounded-full bg-orange-500 border-4 border-white shadow-lg flex items-center justify-center">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-white" viewBox="0 0 24 24" fill="currentColor">
        <path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v2c0 1.1.9 2 2 2h2v10h10V11h2c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-2 12H9V7h8v10z"/>
        <path d="M7 9h10v2H7z"/>
      </svg>
    </div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -36],
  });
};

// Gate code marker icon (purple gate/building)
export const createGateCodeIcon = () => {
  return L.divIcon({
    className: "gate-code-marker",
    html: `<div class="w-8 h-8 rounded-full bg-purple-600 border-4 border-white shadow-lg flex items-center justify-center">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-white" viewBox="0 0 20 20" fill="currentColor">
        <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z"/>
      </svg>
    </div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32],
  });
};

// Map click handler component
function MapClickHandler({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

// Map position updater
function MapUpdater({ center }: { center: L.LatLngExpression }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center);
  }, [center, map]);
  return null;
}

interface MapProps {
  mapCenter: L.LatLngExpression;
  userLocation: L.LatLngExpression | null;
  codes: Code[];
  halalCarts: HalalCart[];
  randomGateCodes: RandomGateCode[];
  formLocation: { lat: number; lng: number } | null;
  onMapClick: (lat: number, lng: number) => void;
  onMarkerClick: (code: Code) => void;
  onHalalCartClick: (cart: HalalCart) => void;
  onRandomGateCodeClick: (gateCode: RandomGateCode) => void;
}

export default function Map({
  mapCenter,
  userLocation,
  codes,
  halalCarts,
  randomGateCodes,
  formLocation,
  onMapClick,
  onMarkerClick,
  onHalalCartClick,
  onRandomGateCodeClick,
}: MapProps) {
  return (
    <MapContainer
      center={mapCenter}
      zoom={DEFAULT_ZOOM}
      className="h-full w-full"
      zoomControl={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapUpdater center={mapCenter} />
      <MapClickHandler onMapClick={onMapClick} />
      
      {/* User location marker */}
      {userLocation && (
        <Marker
          position={userLocation}
          icon={L.divIcon({
            className: "user-location",
            html: `<div class="w-4 h-4 bg-blue-400 rounded-full border-2 border-white shadow-lg"></div>`,
            iconSize: [16, 16],
            iconAnchor: [8, 8],
          })}
        />
      )}

      {/* Code markers */}
      {codes.map((code) => (
        <Marker
          key={code.id}
          position={[code.lat, code.lng]}
          icon={createMarkerIcon()}
          eventHandlers={{
            click: () => onMarkerClick(code),
          }}
        />
      ))}

      {/* Halal cart markers */}
      {halalCarts.map((cart) => (
        <Marker
          key={cart.id}
          position={[cart.lat, cart.lng]}
          icon={createHalalCartIcon()}
          eventHandlers={{
            click: () => onHalalCartClick(cart),
          }}
        />
      ))}

      {/* Random gate code markers */}
      {randomGateCodes.map((gateCode) => (
        <Marker
          key={gateCode.id}
          position={[gateCode.lat, gateCode.lng]}
          icon={createGateCodeIcon()}
          eventHandlers={{
            click: () => onRandomGateCodeClick(gateCode),
          }}
        />
      ))}

      {/* Form location marker */}
      {formLocation && (
        <Marker
          position={[formLocation.lat, formLocation.lng]}
          icon={createMarkerIcon(true)}
        />
      )}
    </MapContainer>
  );
}
