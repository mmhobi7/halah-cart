"use client";

import { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import type { Code, CodeInput, HalalCart, RandomGateCode } from "./components/Map";

// Dynamically import the Map component to avoid SSR issues with Leaflet
const Map = dynamic(() => import("./components/Map"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full flex items-center justify-center bg-gray-100">
      <div className="text-lg text-gray-600">Loading map...</div>
    </div>
  ),
});

// Default center as tuple to avoid Leaflet import
const DEFAULT_CENTER: [number, number] = [40.7128, -74.006]; // NYC

// Halal cart names and specialties
const HALAL_CART_NAMES = [
  "Sam's Halal",
  "Mamoun's Street Food",
  "Adel's Famous",
  "NY Halal Grill",
  "Crown Fried Chicken",
  "Royal Grill",
  "Sammy's Halal",
  "King of Falafel",
  "Shawarma Spot",
  "Halal Bros",
  "Famous Halal Cart",
  "Ali's Food Cart",
  "Baba's Gyro",
  "Street Corner Halal",
  "Midnight Halal",
];

const HALAL_SPECIALTIES = [
  "Chicken over Rice",
  "Lamb Gyro",
  "Falafel over Rice",
  "Chicken Gyro",
  "Combo Platter",
  "Falafel Sandwich",
  "Lamb over Rice",
  "Chicken & Lamb Combo",
  "Cheeseburger",
  "Hot Dogs",
  "Biryani",
  "Shawarma Plate",
];

// Street names for generating random addresses
const STREET_NAMES = [
  "Main St", "Broadway", "5th Ave", "Park Ave", "Lexington Ave",
  "Madison Ave", "W 42nd St", "W 34th St", "Wall St", "Canal St",
  "Delancey St", "Houston St", "Bedford Ave", "Nostrand Ave", "Flatbush Ave",
  "Atlantic Ave", "Queens Blvd", "Roosevelt Ave", "Steinway St", "Jamaica Ave",
  "Kings Hwy", "Ocean Pkwy", "E 14th St", "E 23rd St", "E 86th St",
];

// Gate code types
const GATE_CODE_TYPES = ['gate', 'door', 'lobby', 'elevator'] as const;

// Generate random halal carts near a location
function generateRandomHalalCarts(centerLat: number, centerLng: number, count: number = 5): HalalCart[] {
  const carts: HalalCart[] = [];
  
  for (let i = 0; i < count; i++) {
    // Random offset within ~1km radius
    const latOffset = (Math.random() - 0.5) * 0.018;
    const lngOffset = (Math.random() - 0.5) * 0.018;
    
    const name = HALAL_CART_NAMES[Math.floor(Math.random() * HALAL_CART_NAMES.length)];
    const specialty = HALAL_SPECIALTIES[Math.floor(Math.random() * HALAL_SPECIALTIES.length)];
    
    carts.push({
      id: `halal-${Date.now()}-${i}`,
      lat: centerLat + latOffset,
      lng: centerLng + lngOffset,
      name,
      specialty,
    });
  }
  
  return carts;
}

// Generate random gate codes near a location
function generateRandomGateCodes(centerLat: number, centerLng: number, count: number = 5): RandomGateCode[] {
  const gateCodes: RandomGateCode[] = [];
  
  for (let i = 0; i < count; i++) {
    // Random offset within ~800m radius (slightly smaller than halal carts)
    const latOffset = (Math.random() - 0.5) * 0.014;
    const lngOffset = (Math.random() - 0.5) * 0.014;
    
    const streetNum = Math.floor(Math.random() * 900) + 1;
    const street = STREET_NAMES[Math.floor(Math.random() * STREET_NAMES.length)];
    const type = GATE_CODE_TYPES[Math.floor(Math.random() * GATE_CODE_TYPES.length)];
    
    // Generate random 4-digit code
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    
    gateCodes.push({
      id: `gate-${Date.now()}-${i}`,
      lat: centerLat + latOffset,
      lng: centerLng + lngOffset,
      address: `${streetNum} ${street}`,
      code,
      type,
    });
  }
  
  return gateCodes;
}

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>(DEFAULT_CENTER);
  const [codes, setCodes] = useState<Code[]>([]);
  const [halalCarts, setHalalCarts] = useState<HalalCart[]>([]);
  const [randomGateCodes, setRandomGateCodes] = useState<RandomGateCode[]>([]);
  const [selectedCode, setSelectedCode] = useState<Code | null>(null);
  const [selectedHalalCart, setSelectedHalalCart] = useState<HalalCart | null>(null);
  const [selectedRandomGateCode, setSelectedRandomGateCode] = useState<RandomGateCode | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formLocation, setFormLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastNominatimCall, setLastNominatimCall] = useState(0);

  // Form state
  const [formData, setFormData] = useState<CodeInput>({
    lat: 0,
    lng: 0,
    address: "",
    code: "",
    note: "",
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch codes near a location
  const fetchCodes = useCallback(async (lat: number, lng: number) => {
    try {
      const response = await fetch(`/api/codes?lat=${lat}&lng=${lng}&radius=5`);
      if (response.ok) {
        const data = await response.json();
        setCodes(data.codes);
      }
    } catch (error) {
      console.error("Error fetching codes:", error);
    }
  }, []);

  // Geolocation
  useEffect(() => {
    if (!mounted) return;

    setIsLoading(true);
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const location: [number, number] = [latitude, longitude];
          setUserLocation(location);
          setMapCenter(location);
          fetchCodes(latitude, longitude);
          // Generate some random halal carts and gate codes near user
          setHalalCarts(generateRandomHalalCarts(latitude, longitude, 6));
          setRandomGateCodes(generateRandomGateCodes(latitude, longitude, 5));
          setIsLoading(false);
        },
        (error) => {
          console.error("Geolocation error:", error);
          setGeoError("Location access denied. Search for an address to get started.");
          setIsLoading(false);
          // Still fetch codes at default location and generate random items
          fetchCodes(40.7128, -74.006);
          setHalalCarts(generateRandomHalalCarts(40.7128, -74.006, 6));
          setRandomGateCodes(generateRandomGateCodes(40.7128, -74.006, 5));
        },
        { timeout: 10000, enableHighAccuracy: false }
      );
    } else {
      setGeoError("Geolocation not supported. Search for an address to get started.");
      setIsLoading(false);
      fetchCodes(40.7128, -74.006);
      setHalalCarts(generateRandomHalalCarts(40.7128, -74.006, 6));
      setRandomGateCodes(generateRandomGateCodes(40.7128, -74.006, 5));
    }
  }, [mounted, fetchCodes]);

  // Debounced geocoding for address search
  const geocodeAddress = useCallback(async (query: string) => {
    if (!query.trim()) return;
    
    // Rate limit: max 1 request per second
    const now = Date.now();
    const timeSinceLastCall = now - lastNominatimCall;
    if (timeSinceLastCall < 1000) {
      await new Promise(resolve => setTimeout(resolve, 1000 - timeSinceLastCall));
    }
    
    setLastNominatimCall(Date.now());
    setIsSearching(true);
    
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`,
        { headers: { "User-Agent": "CodeDrop/1.0" } }
      );
      const data = await response.json();
      
      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        const latNum = parseFloat(lat);
        const lngNum = parseFloat(lon);
        setMapCenter([latNum, lngNum]);
        fetchCodes(latNum, lngNum);
        // Generate new random items for this area
        setHalalCarts(generateRandomHalalCarts(latNum, lngNum, 6));
        setRandomGateCodes(generateRandomGateCodes(latNum, lngNum, 5));
      } else {
        alert("Address not found. Try a different search or tap the map to set a location.");
      }
    } catch (error) {
      console.error("Geocoding error:", error);
      alert("Failed to search address. Please try again.");
    } finally {
      setIsSearching(false);
    }
  }, [fetchCodes, lastNominatimCall]);

  // Reverse geocoding for dropped pins
  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    // Rate limit
    const now = Date.now();
    const timeSinceLastCall = now - lastNominatimCall;
    if (timeSinceLastCall < 1000) {
      await new Promise(resolve => setTimeout(resolve, 1000 - timeSinceLastCall));
    }
    
    setLastNominatimCall(Date.now());
    
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
        { headers: { "User-Agent": "CodeDrop/1.0" } }
      );
      const data = await response.json();
      
      if (data && data.display_name) {
        return data.display_name;
      }
      return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    } catch (error) {
      console.error("Reverse geocoding error:", error);
      return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    }
  }, [lastNominatimCall]);

  // Handle map click for submission
  const handleMapClick = useCallback(async (lat: number, lng: number) => {
    setFormLocation({ lat, lng });
    setFormData(prev => ({ ...prev, lat, lng }));
    
    // Get address for clicked location
    const address = await reverseGeocode(lat, lng);
    setFormData(prev => ({ ...prev, lat, lng, address }));
    
    setShowForm(true);
    setSelectedCode(null);
    setSelectedHalalCart(null);
    setSelectedRandomGateCode(null);
  }, [reverseGeocode]);

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.code.trim() || !formData.address.trim()) {
      alert("Please enter both a code and an address.");
      return;
    }

    setIsSubmitting(true);
    
    try {
      const response = await fetch("/api/codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: formData.lat,
          lng: formData.lng,
          address: formData.address,
          code: formData.code,
          note: formData.note || undefined,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setCodes(prev => [...prev, data.code]);
        setShowForm(false);
        setFormData({ lat: 0, lng: 0, address: "", code: "", note: "" });
        setFormLocation(null);
      } else {
        alert("Failed to save code. Please try again.");
      }
    } catch (error) {
      console.error("Submit error:", error);
      alert("Failed to save code. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Copy code to clipboard
  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch (error) {
      console.error("Copy failed:", error);
    }
  };

  // Handle search form submission
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    geocodeAddress(searchQuery);
  };

  // Handle add button click
  const handleAddClick = useCallback(() => {
    setShowForm(true);
    setSelectedCode(null);
    setSelectedHalalCart(null);
    setSelectedRandomGateCode(null);
    // Use current map center as default location
    const lat = mapCenter[0];
    const lng = mapCenter[1];
    setFormLocation({ lat, lng });
    setFormData(prev => ({ ...prev, lat, lng }));
    reverseGeocode(lat, lng).then(address => {
      setFormData(prev => ({ ...prev, address }));
    });
  }, [mapCenter, reverseGeocode]);

  // Handle marker click
  const handleMarkerClick = useCallback((code: Code) => {
    setSelectedCode(code);
    setSelectedHalalCart(null);
    setSelectedRandomGateCode(null);
    setShowForm(false);
  }, []);

  // Handle halal cart click
  const handleHalalCartClick = useCallback((cart: HalalCart) => {
    setSelectedHalalCart(cart);
    setSelectedCode(null);
    setSelectedRandomGateCode(null);
    setShowForm(false);
  }, []);

  // Handle random gate code click
  const handleRandomGateCodeClick = useCallback((gateCode: RandomGateCode) => {
    setSelectedRandomGateCode(gateCode);
    setSelectedCode(null);
    setSelectedHalalCart(null);
    setShowForm(false);
  }, []);

  // Spawn more halal carts
  const spawnMoreHalalCarts = () => {
    const lat = mapCenter[0];
    const lng = mapCenter[1];
    const newCarts = generateRandomHalalCarts(lat, lng, 5);
    setHalalCarts(prev => [...prev, ...newCarts]);
  };

  // Clear halal carts
  const clearHalalCarts = () => {
    setHalalCarts([]);
    setSelectedHalalCart(null);
  };

  // Spawn more random gate codes
  const spawnMoreGateCodes = () => {
    const lat = mapCenter[0];
    const lng = mapCenter[1];
    const newGateCodes = generateRandomGateCodes(lat, lng, 5);
    setRandomGateCodes(prev => [...prev, ...newGateCodes]);
  };

  // Clear random gate codes
  const clearGateCodes = () => {
    setRandomGateCodes([]);
    setSelectedRandomGateCode(null);
  };

  if (!mounted) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-gray-100">
        <div className="text-lg text-gray-600">Loading map...</div>
      </div>
    );
  }

  return (
    <div className="h-screen w-full relative">
      {/* Loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-white/80">
          <div className="text-lg text-gray-600">Finding your location...</div>
        </div>
      )}

      {/* Search bar */}
      <div className="absolute top-4 left-4 right-4 z-[1000] max-w-md mx-auto">
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            placeholder="Search address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 px-4 py-3 rounded-xl border-0 shadow-lg bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={isSearching || !searchQuery.trim()}
            className="px-4 py-3 bg-blue-500 text-white rounded-xl shadow-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-600 transition-colors"
          >
            {isSearching ? "..." : "Search"}
          </button>
        </form>
        {geoError && (
          <div className="mt-2 px-4 py-2 bg-yellow-100 text-yellow-800 rounded-lg text-sm">
            {geoError}
          </div>
        )}
      </div>

      {/* Halal cart & Gate code controls */}
      <div className="absolute top-20 left-4 z-[1000] flex flex-col gap-2 max-w-[200px]">
        {/* Halal Carts Panel */}
        <div className="bg-white rounded-xl shadow-lg p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-4 h-4 rounded-full bg-orange-500"></div>
            <span className="text-sm font-medium text-gray-700">Halal Carts: {halalCarts.length}</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={spawnMoreHalalCarts}
              className="flex-1 px-3 py-2 bg-orange-500 text-white text-xs font-medium rounded-lg hover:bg-orange-600 transition-colors"
            >
              + Add
            </button>
            <button
              onClick={clearHalalCarts}
              className="px-3 py-2 bg-gray-200 text-gray-700 text-xs font-medium rounded-lg hover:bg-gray-300 transition-colors"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Gate Codes Panel */}
        <div className="bg-white rounded-xl shadow-lg p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-4 h-4 rounded-full bg-purple-600"></div>
            <span className="text-sm font-medium text-gray-700">Gate Codes: {randomGateCodes.length}</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={spawnMoreGateCodes}
              className="flex-1 px-3 py-2 bg-purple-600 text-white text-xs font-medium rounded-lg hover:bg-purple-700 transition-colors"
            >
              + Add
            </button>
            <button
              onClick={clearGateCodes}
              className="px-3 py-2 bg-gray-200 text-gray-700 text-xs font-medium rounded-lg hover:bg-gray-300 transition-colors"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Map */}
      <Map
        mapCenter={mapCenter}
        userLocation={userLocation}
        codes={codes}
        halalCarts={halalCarts}
        randomGateCodes={randomGateCodes}
        formLocation={formLocation}
        onMapClick={handleMapClick}
        onMarkerClick={handleMarkerClick}
        onHalalCartClick={handleHalalCartClick}
        onRandomGateCodeClick={handleRandomGateCodeClick}
      />

      {/* Floating add button */}
      <button
        onClick={handleAddClick}
        className="absolute bottom-24 right-4 z-[1000] w-14 h-14 bg-blue-500 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-blue-600 transition-colors"
        aria-label="Add code"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
      </button>

      {/* Bottom sheet */}
      <div className="absolute bottom-0 left-0 right-0 z-[1000]">
        {(selectedCode || selectedHalalCart || selectedRandomGateCode || showForm) && (
          <div className="animate-slide-up bg-white rounded-t-2xl shadow-2xl max-h-[50vh] overflow-hidden">
            {/* Handle bar */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-12 h-1.5 bg-gray-300 rounded-full"></div>
            </div>

            <div className="bottom-sheet-content overflow-y-auto p-4 pb-8 relative">
              {/* Close button */}
              <button
                onClick={() => {
                  setSelectedCode(null);
                  setSelectedHalalCart(null);
                  setSelectedRandomGateCode(null);
                  setShowForm(false);
                  setFormLocation(null);
                }}
                className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600"
                aria-label="Close"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

              {/* View Code */}
              {selectedCode && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900 pr-8">{selectedCode.address}</h2>
                    {selectedCode.note && (
                      <p className="text-sm text-gray-500 mt-1">{selectedCode.note}</p>
                    )}
                  </div>
                  
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                    <p className="text-sm text-blue-600 font-medium mb-1">Access Code</p>
                    <div className="flex items-center justify-between gap-4">
                      <code className="text-2xl font-bold text-blue-900 tracking-wider">{selectedCode.code}</code>
                      <button
                        onClick={() => copyCode(selectedCode.code)}
                        className="px-4 py-2 bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-600 transition-colors whitespace-nowrap"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* View Halal Cart */}
              {selectedHalalCart && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-orange-500 flex items-center justify-center">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v2c0 1.1.9 2 2 2h2v10h10V11h2c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-2 12H9V7h8v10z"/>
                        <path d="M7 9h10v2H7z"/>
                      </svg>
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900">{selectedHalalCart.name}</h2>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                        Halal Cart
                      </span>
                    </div>
                  </div>
                  
                  <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
                    <p className="text-sm text-orange-600 font-medium mb-1">Specialty</p>
                    <p className="text-xl font-bold text-orange-900">{selectedHalalCart.specialty}</p>
                  </div>

                  <p className="text-sm text-gray-500">
                    📍 Located nearby. Look for the yellow cart with the halal sign!
                  </p>
                </div>
              )}

              {/* View Random Gate Code */}
              {selectedRandomGateCode && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-purple-600 flex items-center justify-center">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z"/>
                      </svg>
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900 pr-8">{selectedRandomGateCode.address}</h2>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 capitalize">
                        {selectedRandomGateCode.type}
                      </span>
                    </div>
                  </div>
                  
                  <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
                    <p className="text-sm text-purple-600 font-medium mb-1">Access Code</p>
                    <div className="flex items-center justify-between gap-4">
                      <code className="text-3xl font-bold text-purple-900 tracking-widest">{selectedRandomGateCode.code}</code>
                      <button
                        onClick={() => copyCode(selectedRandomGateCode.code)}
                        className="px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors whitespace-nowrap"
                      >
                        Copy
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-gray-400">
                    ℹ️ This is a randomly generated code for demonstration purposes.
                  </p>
                </div>
              )}

              {/* Submit Form */}
              {showForm && (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <h2 className="text-lg font-semibold text-gray-900">Add Access Code</h2>
                  
                  <p className="text-sm text-gray-500">
                    Tap on the map or edit the address below.
                  </p>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                    <input
                      type="text"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      placeholder="Building address"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Access Code</label>
                    <input
                      type="text"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                      placeholder="e.g. 1234"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg font-semibold tracking-wider"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Note (optional)</label>
                    <input
                      type="text"
                      value={formData.note}
                      onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                      placeholder="e.g. Front gate, side door"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 bg-blue-500 text-white font-semibold rounded-xl hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {isSubmitting ? "Saving..." : "Save Code"}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Empty state - show hint when nothing is selected */}
        {!selectedCode && !selectedHalalCart && !selectedRandomGateCode && !showForm && codes.length === 0 && !isLoading && (
          <div className="bg-white rounded-t-2xl shadow-lg p-4 text-center">
            <p className="text-gray-500">No codes found nearby.</p>
            <p className="text-sm text-gray-400 mt-1">Tap the + button to add one!</p>
          </div>
        )}
      </div>
    </div>
  );
}
