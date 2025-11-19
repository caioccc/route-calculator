import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet-routing-machine';
import 'leaflet.locatecontrol';
import { CalculatedRoute, SavedRoute } from '@/types';
import { notifications } from '@mantine/notifications';

interface Props {
  calculatedRoute: CalculatedRoute | null;
  selectedRoute: SavedRoute | null;
  onMarkerMoved: (index: number, lat: number, lng: number) => void;
}

// Coordenadas de Campina Grande - PB
const CAMPINA_GRANDE_COORDS: [number, number] = [-7.2306, -35.8813];

export default function MapView({ calculatedRoute, selectedRoute, onMarkerMoved }: Props) {
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const polylineRef = useRef<L.Polyline | null>(null);

  // Inicializar mapa
  useEffect(() => {
    // Garante que o código só rode no cliente
    if (typeof window === 'undefined') return;

    if (!mapRef.current) {
      // Criar mapa
      const map = L.map('map').setView(CAMPINA_GRANDE_COORDS, 12);

      // Adicionar tile layer (OpenStreetMap)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      // Adicionar controle de localização (se disponível)
      if (L.control && typeof L.control.locate === 'function') {
        L.control.locate({
          position: 'topright',
          strings: {
            title: 'Mostrar minha localização',
          },
          locateOptions: {
            enableHighAccuracy: true,
          },
        }).addTo(map);
      } else {
        // Opcional: log de erro para depuração
        console.warn('L.control.locate não está disponível. Verifique a importação do plugin leaflet.locatecontrol.');
      }

      mapRef.current = map;
    }

    // Cleanup
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Limpar marcadores e polylines anteriores
  const clearMap = () => {
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    if (polylineRef.current) {
      polylineRef.current.remove();
      polylineRef.current = null;
    }
  };

  // Desenhar rota calculada
  useEffect(() => {
    if (!mapRef.current || !calculatedRoute) return;

    clearMap();

    const map = mapRef.current;

    // Criar ícones customizados
    const originIcon = L.icon({
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41],
    });

    const destinationIcon = L.icon({
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41],
    });

    // Adicionar marcadores arrastáveis
    calculatedRoute.coordinates.forEach((coord, index) => {
      const isOrigin = index === 0;
      // Endereço inicial do marker
      let enderecoPopup = '';
      if (calculatedRoute.addresses && calculatedRoute.addresses[index]) {
        enderecoPopup = calculatedRoute.addresses[index];
      } else {
        enderecoPopup = isOrigin ? 'Origem' : `Destino ${index}`;
      }
      const marker = L.marker([coord.lat, coord.lng], {
        icon: isOrigin ? originIcon : destinationIcon,
        draggable: true,
      })
        .bindPopup(enderecoPopup)
        .addTo(map);

      // Listener para dragend
      marker.on('dragend', async () => {
        const { lat, lng } = marker.getLatLng();
        // Reverse geocoding Nominatim
        try {
          // const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`);
          // const data = await response.json();
          // // Monta endereço resumido
          // const addr = data.address || {};
          // const rua = addr.road || '';
          // const bairro = addr.suburb || '';
          // const cidade = addr.city || addr.town || addr.village || '';
          // const enderecoFormatado = [rua, bairro, cidade].filter(Boolean).join(', ') || data.display_name;
          // Chama callback para atualizar endereço e recalcular rota
          onMarkerMoved(index, lat, lng);
          // marker.bindPopup(enderecoFormatado).openPopup();
        } catch {
          marker.bindPopup('Endereço não encontrado').openPopup();
        }
      });

      markersRef.current.push(marker);
    });

    // Desenhar polyline da rota
    if (calculatedRoute.geometry && calculatedRoute.geometry.coordinates) {
      const latlngs: [number, number][] = calculatedRoute.geometry.coordinates.map(
        (coord: [number, number]) => [coord[1], coord[0]] // GeoJSON usa [lng, lat], Leaflet usa [lat, lng]
      );

      const polyline = L.polyline(latlngs, {
        color: '#228be6',
        weight: 5,
        opacity: 0.7,
      }).addTo(map);

      polylineRef.current = polyline;

      // Ajustar visualização para mostrar toda a rota
      map.fitBounds(polyline.getBounds(), { padding: [50, 50] });
    }
  }, [calculatedRoute]);

  // Desenhar rota salva selecionada
  useEffect(() => {
    if (!mapRef.current || !selectedRoute) return;

    clearMap();

    const map = mapRef.current;

    // Criar ícones
    const originIcon = L.icon({
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41],
    });

    const destinationIcon = L.icon({
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41],
    });

    // Marcador de origem
    const originMarker = L.marker(
      [selectedRoute.origin.coordinates.lat, selectedRoute.origin.coordinates.lng],
      { icon: originIcon }
    )
      .bindPopup(`<b>Origem:</b><br/>${selectedRoute.origin.address}`)
      .addTo(map);
    markersRef.current.push(originMarker);

    // Marcadores de destino
    selectedRoute.destinations.forEach((dest, index) => {
      const marker = L.marker([dest.coordinates.lat, dest.coordinates.lng], {
        icon: destinationIcon,
      })
        .bindPopup(`<b>Destino ${index + 1}:</b><br/>${dest.address}`)
        .addTo(map);
      markersRef.current.push(marker);
    });

    // Desenhar polyline
    if (selectedRoute.geometry && selectedRoute.geometry.coordinates) {
      const latlngs: [number, number][] = selectedRoute.geometry.coordinates.map(
        (coord: [number, number]) => [coord[1], coord[0]]
      );

      const polyline = L.polyline(latlngs, {
        color: '#7950f2',
        weight: 5,
        opacity: 0.7,
      }).addTo(map);

      polylineRef.current = polyline;

      // Ajustar visualização
      map.fitBounds(polyline.getBounds(), { padding: [50, 50] });
    }
  }, [selectedRoute]);

  return <div id="map" style={{ width: '100%', height: '100%' }} />;
}
