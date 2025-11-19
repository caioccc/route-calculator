import axios from 'axios';
import { Coordinates, GeocodeSuggestion } from '@/types';

const NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org';

// Cache em memória para reduzir chamadas à API
const geocodeCache: Map<string, GeocodeSuggestion[]> = new Map();
const reverseGeocodeCache: Map<string, string> = new Map();

/**
 * Busca sugestões de endereços usando Nominatim
 */
export async function searchAddress(query: string): Promise<GeocodeSuggestion[]> {
  if (!query || query.length < 3) {
    return [];
  }

  // Verificar cache
  const cacheKey = query.toLowerCase();
  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey)!;
  }

  try {
    const response = await axios.get(`${NOMINATIM_BASE_URL}/search`, {
      params: {
        q: query,
        format: 'json',
        addressdetails: 1,
        limit: 5,
        countrycodes: 'br', // Limitar ao Brasil
      },
      headers: {
        'User-Agent': 'RouteCalculatorApp/1.0', // Nominatim requer User-Agent
      },
    });

    const suggestions = response.data as GeocodeSuggestion[];

    // Salvar no cache
    geocodeCache.set(cacheKey, suggestions);

    return suggestions;
  } catch (error) {
    console.error('Erro ao buscar endereço:', error);

    if (axios.isAxiosError(error) && error.response?.status === 429) {
      throw new Error('Limite de requisições atingido. Aguarde alguns instantes.');
    }

    throw new Error('Erro ao buscar endereço. Tente novamente.');
  }
}

/**
 * Converte endereço em coordenadas
 */
export async function geocodeAddress(address: string): Promise<Coordinates | null> {
  try {
    const suggestions = await searchAddress(address);

    if (suggestions.length === 0) {
      return null;
    }

    const first = suggestions[0];
    return {
      lat: parseFloat(first.lat),
      lng: parseFloat(first.lon),
    };
  } catch (error) {
    console.error('Erro ao geocodificar endereço:', error);
    return null;
  }
}

/**
 * Converte coordenadas em endereço (reverse geocoding)
 */
export async function reverseGeocode(coordinates: Coordinates): Promise<string> {
  const cacheKey = `${coordinates.lat},${coordinates.lng}`;

  if (reverseGeocodeCache.has(cacheKey)) {
    return reverseGeocodeCache.get(cacheKey)!;
  }

  try {
    const response = await axios.get(`${NOMINATIM_BASE_URL}/reverse`, {
      params: {
        lat: coordinates.lat,
        lon: coordinates.lng,
        format: 'json',
      },
      headers: {
        'User-Agent': 'RouteCalculatorApp/1.0',
      },
    });

    const address = response.data.display_name;
    reverseGeocodeCache.set(cacheKey, address);

    return address;
  } catch (error) {
    console.error('Erro no reverse geocoding:', error);
    return `${coordinates.lat}, ${coordinates.lng}`;
  }
}