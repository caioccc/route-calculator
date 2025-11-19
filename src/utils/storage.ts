import { SavedRoute } from '@/types';

const STORAGE_KEY = 'saved_routes';

// Cache para evitar leituras repetidas
let routesCache: SavedRoute[] | null = null;

export const storage = {
  /**
   * Salva uma nova rota no localStorage
   */
  saveRoute(route: SavedRoute): boolean {
    try {
      const routes = this.getRoutes();

      // Verificar duplicatas (mesma origem, destinos e data próxima)
      const isDuplicate = routes.some(r => {
        const sameOrigin = r.origin.address === route.origin.address;
        const sameDestinations = r.destinations.length === route.destinations.length &&
          r.destinations.every((d, i) => d.address === route.destinations[i].address);
        const sameDay = new Date(r.createdAt).toDateString() === new Date(route.createdAt).toDateString();

        return sameOrigin && sameDestinations && sameDay;
      });

      if (isDuplicate) {
        return false;
      }

      routes.push(route);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(routes));
      routesCache = routes;
      return true;
    } catch (error) {
      console.error('Erro ao salvar rota:', error);
      return false;
    }
  },

  /**
   * Retorna todas as rotas salvas
   */
  getRoutes(): SavedRoute[] {
    if (routesCache) {
      return routesCache;
    }

    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (!data) {
        routesCache = [];
        return [];
      }

      const routes = JSON.parse(data) as SavedRoute[];
      // Converter strings de data para objetos Date
      routes.forEach(route => {
        route.createdAt = new Date(route.createdAt);
      });

      routesCache = routes;
      return routes;
    } catch (error) {
      console.error('Erro ao carregar rotas:', error);
      routesCache = [];
      return [];
    }
  },

  /**
   * Exclui uma rota pelo ID
   */
  deleteRoute(id: string): boolean {
    try {
      const routes = this.getRoutes();
      const filteredRoutes = routes.filter(r => r.id !== id);

      localStorage.setItem(STORAGE_KEY, JSON.stringify(filteredRoutes));
      routesCache = filteredRoutes;
      return true;
    } catch (error) {
      console.error('Erro ao excluir rota:', error);
      return false;
    }
  },

  /**
   * Retorna uma rota específica pelo ID
   */
  getRouteById(id: string): SavedRoute | null {
    const routes = this.getRoutes();
    return routes.find(r => r.id === id) || null;
  },

  /**
   * Limpa o cache (útil para forçar reload)
   */
  clearCache(): void {
    routesCache = null;
  }
};