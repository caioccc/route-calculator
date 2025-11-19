import { useState } from 'react';
import Head from 'next/head';
import dynamic from 'next/dynamic';
import { RouteFormData, SavedRoute, CalculatedRoute, Coordinates } from '@/types';
import SidebarForm from '@/components/SidebarForm';

// Importar MapView dinamicamente para evitar SSR (Leaflet não funciona com SSR)
const MapView = dynamic(() => import('@/components/MapView'), {
  ssr: false,
  loading: () => <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Carregando mapa...</div>
});

export default function Home() {
  const [calculatedRoute, setCalculatedRoute] = useState<CalculatedRoute | null>(null);
  const [currentFormData, setCurrentFormData] = useState<RouteFormData | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<SavedRoute | null>(null);

  const handleRouteCalculated = (route: CalculatedRoute, formData: RouteFormData) => {
    setCalculatedRoute(route);
    setCurrentFormData(formData);
    setSelectedRoute(null); // Limpar rota selecionada ao calcular nova rota
  };

  const handleRouteSelected = (route: SavedRoute) => {
    setSelectedRoute(route);
    setCalculatedRoute(null); // Limpar cálculo ao visualizar rota salva
  };

  return (
    <>
      <Head>
        <title>Calculadora de Rotas - Sistema de Rotas</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="main-layout">
        <div className="sidebar">
          <SidebarForm
            onRouteCalculated={handleRouteCalculated}
            calculatedRoute={calculatedRoute}
            currentFormData={currentFormData}
            onRouteSelected={handleRouteSelected}
          />
        </div>

        <div className="map-container">
          <MapView
            calculatedRoute={calculatedRoute}
            selectedRoute={selectedRoute}
          />
        </div>
      </div>
    </>
  );
}