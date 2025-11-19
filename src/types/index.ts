/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Waypoint {
  id: string;
  address: string;
  coordinates?: Coordinates;
}

export interface RouteFormData {
  origin: string;
  destinations: Waypoint[];
  consumption: number;
  fuelPrice: number;
  calculateReturn: boolean;
}

export interface SavedRoute {
  id: string;
  name: string;
  createdAt: Date;
  origin: {
    address: string;
    coordinates: Coordinates;
  };
  destinations: {
    address: string;
    coordinates: Coordinates;
  }[];
  consumption: number;
  fuelPrice: number;
  calculateReturn: boolean;
  totalDistance: number; // km
  estimatedTime: number; // minutos
  estimatedCost: number; // R$
  geometry: any; // GeoJSON da rota
}

export interface GeocodeSuggestion {
  display_name: string;
  lat: string;
  lon: string;
  place_id: string;
}

export interface CalculatedRoute {
  coordinates: Coordinates[];
  totalDistance: number;
  estimatedTime: number;
  geometry: any;
  addresses?: string[]; // Endereços dos pontos (origem e destinos)
}