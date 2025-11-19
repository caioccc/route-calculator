import axios from 'axios';
import { Coordinates, CalculatedRoute } from '@/types';

const OSRM_BASE_URL = 'https://router.project-osrm.org';

/**
 * Calcula rota usando OSRM API
 */
export async function calculateRoute(
  waypoints: Coordinates[],
  calculateReturn: boolean = false
): Promise<CalculatedRoute> {
  if (waypoints.length < 2) {
    throw new Error('É necessário pelo menos 2 pontos para calcular uma rota');
  }

  // Se calcular volta, adicionar ponto de origem no final
  const points = calculateReturn ? [...waypoints, waypoints[0]] : waypoints;

  // Construir string de coordenadas para OSRM
  // Formato: lng,lat;lng,lat;...
  const coordinates = points
    .map(p => `${p.lng},${p.lat}`)
    .join(';');

  try {
    const response = await axios.get(
      `${OSRM_BASE_URL}/route/v1/driving/${coordinates}`,
      {
        params: {
          overview: 'full',
          geometries: 'geojson',
          steps: false,
        },
      }
    );

    if (!response.data.routes || response.data.routes.length === 0) {
      throw new Error('Nenhuma rota encontrada');
    }

    const route = response.data.routes[0];

    return {
      coordinates: points,
      totalDistance: route.distance / 1000, // converter metros para km
      estimatedTime: route.duration / 60, // converter segundos para minutos
      geometry: route.geometry,
    };
  } catch (error) {
    console.error('Erro ao calcular rota:', error);

    if (axios.isAxiosError(error)) {
      if (error.response?.status === 429) {
        throw new Error('Limite de requisições atingido. Aguarde alguns instantes.');
      }
      if (error.code === 'ERR_NETWORK') {
        throw new Error('Erro de conexão. Verifique sua internet.');
      }
    }

    throw new Error('Erro ao calcular rota. Tente novamente.');
  }
}

/**
 * Calcula o custo estimado da rota
 */
export function calculateCost(
  distance: number,
  consumption: number,
  fuelPrice: number
): number {
  if (consumption <= 0) {
    return 0;
  }

  const litersNeeded = distance / consumption;
  return litersNeeded * fuelPrice;
}