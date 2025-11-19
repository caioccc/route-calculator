import { useState, useEffect } from 'react';
import { useForm, Controller, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Stack,
  TextInput,
  NumberInput,
  Button,
  Switch,
  Menu,
  ActionIcon,
  Group,
  Text,
  Paper,
  Divider,
  Box,
  Loader,
  CloseButton,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconPlus, IconTrash, IconMenu2, IconHistory, IconDeviceFloppy, IconMapPin } from '@tabler/icons-react';
import { RouteFormData, CalculatedRoute, Coordinates, SavedRoute, GeocodeSuggestion } from '@/types';
import { searchAddress, geocodeAddress } from '@/services/geocode';
import { calculateRoute, calculateCost } from '@/services/routing';
import { storage } from '@/utils/storage';
import { useDebounce } from '@/hooks/useDebounce';
// Hook para debouncing de múltiplos valores
function useMultiDebounce(values: { [key: string]: string }, delay: number) {
  const [debounced, setDebounced] = useState(values);
  useEffect(() => {
    const handlers = Object.entries(values).map(([key, value]) => {
      return setTimeout(() => {
        setDebounced(prev => ({ ...prev, [key]: value }));
      }, delay);
    });
    return () => {
      handlers.forEach(clearTimeout);
    };
  }, [values, delay]);
  return debounced;
}
import PreviousRoutesModal from './PreviousRoutesModal';

// Schema de validação com Zod
const routeSchema = z.object({
  origin: z.string().min(3, 'Origem deve ter pelo menos 3 caracteres'),
  destinations: z.array(z.object({
    id: z.string(),
    address: z.string().min(3, 'Destino deve ter pelo menos 3 caracteres'),
  })).min(1, 'Adicione pelo menos um destino'),
  consumption: z.number().positive('Consumo deve ser maior que zero'),
  fuelPrice: z.number().min(0, 'Preço do combustível deve ser maior ou igual a zero'),
  calculateReturn: z.boolean(),
});

type FormData = z.infer<typeof routeSchema>;

interface Props {
  onRouteCalculated: (route: CalculatedRoute, formData: RouteFormData) => void;
  calculatedRoute: CalculatedRoute | null;
  currentFormData: RouteFormData | null;
  onRouteSelected: (route: SavedRoute) => void;
}

export default function SidebarForm({ onRouteCalculated, calculatedRoute, currentFormData, onRouteSelected }: Props) {
  const [isCalculating, setIsCalculating] = useState(false);
  const [modalOpened, setModalOpened] = useState(false);

  // Sugestões de endereços
  const [originSuggestions, setOriginSuggestions] = useState<GeocodeSuggestion[]>([]);
  const [originQuery, setOriginQuery] = useState('');
  const [destinationQueries, setDestinationQueries] = useState<{ [key: string]: string }>({});
  // Debounce para cada destino
  const [destinationSuggestions, setDestinationSuggestions] = useState<{ [key: string]: GeocodeSuggestion[] }>({});
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  const debouncedOriginQuery = useDebounce(originQuery, 1000);
  const debouncedDestinationQueries = useMultiDebounce(destinationQueries, 1000);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(routeSchema),
    defaultValues: {
      origin: '',
      destinations: [{ id: '1', address: '' }],
      consumption: 10,
      fuelPrice: 5.5,
      calculateReturn: false,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'destinations',
  });

  const watchOrigin = watch('origin');

  // Buscar sugestões para origem
  useEffect(() => {
    if (debouncedOriginQuery.length >= 3) {
      setLoadingSuggestions(true);
      searchAddress(debouncedOriginQuery)
        .then(suggestions => {
          setOriginSuggestions(suggestions);
        })
        .catch(error => {
          notifications.show({
            title: 'Erro',
            message: error.message || 'Erro ao buscar sugestões',
            color: 'red',
          });
        })
        .finally(() => {
          setLoadingSuggestions(false);
        });
    } else {
      setOriginSuggestions([]);
    }
  }, [debouncedOriginQuery]);

  // Busca de sugestões de destino apenas ao perder o foco ou pressionar Enter
  useEffect(() => {
    Object.entries(debouncedDestinationQueries).forEach(([id, query]) => {
      if (query.length >= 3) {
        searchAddress(query)
          .then(suggestions => {
            setDestinationSuggestions(prev => ({
              ...prev,
              [id]: suggestions,
            }));
          })
          .catch(error => {
            notifications.show({
              title: 'Erro',
              message: error.message || 'Erro ao buscar sugestões',
              color: 'red',
            });
          });
      } else {
        setDestinationSuggestions(prev => {
          const updated = { ...prev };
          delete updated[id];
          return updated;
        });
      }
    });
  }, [debouncedDestinationQueries]);

  const onSubmit = async (data: FormData) => {
    setIsCalculating(true);

    try {
      // Geocodificar origem
      const originCoords = await geocodeAddress(data.origin);
      if (!originCoords) {
        throw new Error('Não foi possível encontrar as coordenadas da origem');
      }

      // Geocodificar destinos
      const destinationCoords: Coordinates[] = [];
      for (const dest of data.destinations) {
        const coords = await geocodeAddress(dest.address);
        if (!coords) {
          throw new Error(`Não foi possível encontrar as coordenadas de: ${dest.address}`);
        }
        destinationCoords.push(coords);
      }

      // Montar waypoints para rota
      const waypoints = [originCoords, ...destinationCoords];

      // Calcular rota
      const route = await calculateRoute(waypoints, data.calculateReturn);

      // Preparar dados do formulário com coordenadas
      const formData: RouteFormData = {
        ...data,
        destinations: data.destinations.map((dest, index) => ({
          ...dest,
          coordinates: destinationCoords[index],
        })),
      };

      onRouteCalculated(route, formData);

      notifications.show({
        title: 'Sucesso',
        message: `Rota calculada! Distância: ${route.totalDistance.toFixed(2)} km`,
        color: 'green',
      });
    } catch (error: any) {
      notifications.show({
        title: 'Erro ao calcular rota',
        message: error.message || 'Erro desconhecido',
        color: 'red',
      });
    } finally {
      setIsCalculating(false);
    }
  };

  const handleSaveRoute = () => {
    if (!calculatedRoute || !currentFormData) {
      notifications.show({
        title: 'Aviso',
        message: 'Calcule uma rota antes de salvar',
        color: 'yellow',
      });
      return;
    }

    const cost = calculateCost(
      calculatedRoute.totalDistance,
      currentFormData.consumption,
      currentFormData.fuelPrice
    );

    // Geocodificar origem para obter coordenadas
    geocodeAddress(currentFormData.origin).then(originCoords => {
      if (!originCoords) {
        notifications.show({
          title: 'Erro',
          message: 'Erro ao obter coordenadas da origem',
          color: 'red',
        });
        return;
      }

      const savedRoute: SavedRoute = {
        id: `route_${Date.now()}`,
        name: `Rota ${new Date().toLocaleString('pt-BR')}`,
        createdAt: new Date(),
        origin: {
          address: currentFormData.origin,
          coordinates: originCoords,
        },
        destinations: currentFormData.destinations.map(d => ({
          address: d.address,
          coordinates: d.coordinates!,
        })),
        consumption: currentFormData.consumption,
        fuelPrice: currentFormData.fuelPrice,
        calculateReturn: currentFormData.calculateReturn,
        totalDistance: calculatedRoute.totalDistance,
        estimatedTime: calculatedRoute.estimatedTime,
        estimatedCost: cost,
        geometry: calculatedRoute.geometry,
      };
      const success = storage.saveRoute(savedRoute);
      if (success) {
        notifications.show({
          title: 'Sucesso',
          message: 'Rota salva com sucesso',
          color: 'green',
        });
        setModalOpened(false);
      } else {
        notifications.show({
          title: 'Erro',
          message: 'Falha ao salvar a rota',
          color: 'red',
        });
      }
    });
  };

  const selectOriginSuggestion = (suggestion: GeocodeSuggestion) => {
    setValue('origin', suggestion.display_name);
    setOriginQuery('');
    setOriginSuggestions([]);
  };
  const selectDestinationSuggestion = (index: number, suggestion: GeocodeSuggestion) => {
    setValue(`destinations.${index}.address`, suggestion.display_name);

    setDestinationQueries(prev => {
      const updated = { ...prev };
      delete updated[fields[index].id];
      return updated;
    });

    setDestinationSuggestions(prev => {
      const updated = { ...prev };
      delete updated[fields[index].id];
      return updated;
    });
  };

  return (
    <>
      <Paper p="md" style={{ height: '100%' }}>
        <Stack spacing="md">
          <Group position="apart">
            <Text size="xl" weight={700}>Calcular Rota</Text>
            <Menu shadow="md" width={200}>
              <Menu.Target>
                <ActionIcon variant="light" size="lg">
                  <IconMenu2 size={20} />
                </ActionIcon>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item
                  icon={<IconHistory size={16} />}
                  onClick={() => setModalOpened(true)}
                >
                  Rotas anteriores
                </Menu.Item>
                <Menu.Item
                  icon={<IconDeviceFloppy size={16} />}
                  onClick={handleSaveRoute}
                  disabled={!calculatedRoute}
                >
                  Salvar rota
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
          <Divider />

          <form onSubmit={handleSubmit(onSubmit)}>
            <Stack spacing="md">
              {/* Origem */}
              <Box style={{ position: 'relative' }}>
                <Controller
                  name="origin"
                  control={control}
                  render={({ field }) => (
                    <TextInput
                      {...field}
                      label="Origem"
                      placeholder="Digite o endereço de origem"
                      icon={<IconMapPin size={16} />}
                      error={errors.origin?.message}
                      onChange={(e) => {
                        field.onChange(e);
                        setOriginQuery(e.target.value);
                      }}
                      rightSection={loadingSuggestions && <Loader size="xs" />}
                    />
                  )}
                />
                {originSuggestions.length > 0 && (
                  <Paper
                    shadow="md"
                    p="xs"
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      zIndex: 1000,
                      maxHeight: '200px',
                      overflowY: 'auto',
                    }}
                  >
                    {originSuggestions.map((suggestion) => (
                      <div
                        key={suggestion.place_id}
                        className="suggestion-item"
                        onClick={() => selectOriginSuggestion(suggestion)}
                      >
                        <Text size="sm">{suggestion.display_name}</Text>
                      </div>
                    ))}
                  </Paper>
                )}
              </Box>          {/* Destinos */}
              <Box>
                <Text size="sm" weight={500} mb="xs">Destinos</Text>
                <Stack spacing="xs">
                  {fields.map((field, index) => (
                    <Box key={field.id} style={{ position: 'relative' }}>
                      <Group spacing="xs" align="flex-start">
                        <Controller
                          name={`destinations.${index}.address`}
                          control={control}
                          render={({ field: inputField }) => (
                            <TextInput
                              {...inputField}
                              placeholder={`Destino ${index + 1}`}
                              style={{ flex: 1 }}
                              error={errors.destinations?.[index]?.address?.message}
                              onChange={(e) => {
                                inputField.onChange(e);
                                setDestinationQueries(prev => ({
                                  ...prev,
                                  [field.id]: e.target.value,
                                }));
                              }}
                            />
                          )}
                        />
                        {fields.length > 1 && (
                          <ActionIcon
                            color="red"
                            variant="light"
                            onClick={() => remove(index)}
                          >
                            <IconTrash size={16} />
                          </ActionIcon>
                        )}
                      </Group>
                      {destinationSuggestions[field.id]?.length > 0 && (
                        <Paper
                          shadow="md"
                          p="xs"
                          style={{
                            position: 'absolute',
                            top: '100%',
                            left: 0,
                            right: 0,
                            zIndex: 1000,
                            maxHeight: '200px',
                            overflowY: 'auto',
                          }}
                        >
                          {destinationSuggestions[field.id].map((suggestion) => (
                            <div
                              key={suggestion.place_id}
                              className="suggestion-item"
                              onClick={() => selectDestinationSuggestion(index, suggestion)}
                            >
                              <Text size="sm">{suggestion.display_name}</Text>
                            </div>
                          ))}
                        </Paper>
                      )}
                    </Box>
                  ))}
                </Stack>
                <Button
                  leftIcon={<IconPlus size={16} />}
                  variant="light"
                  size="xs"
                  mt="xs"
                  onClick={() => append({ id: `${Date.now()}`, address: '' })}
                >
                  Adicionar parada
                </Button>
              </Box>          {/* Consumo e Preço */}
              <Group grow>
                <Controller
                  name="consumption"
                  control={control}
                  render={({ field }) => (
                    <NumberInput
                      {...field}
                      label="Consumo (km/l)"
                      placeholder="10"
                      min={0.1}
                      step={0.1}
                      precision={1}
                      error={errors.consumption?.message}
                    />
                  )}
                />
                <Controller
                  name="fuelPrice"
                  control={control}
                  render={({ field }) => (
                    <NumberInput
                      {...field}
                      label="Preço combustível (R$)"
                      placeholder="5.50"
                      min={0}
                      step={0.01}
                      precision={2}
                      error={errors.fuelPrice?.message}
                      icon={<Text size="sm">R$</Text>}
                    />
                  )}
                />
              </Group>          {/* Switch Calcular Volta */}
              <Controller
                name="calculateReturn"
                control={control}
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onChange={field.onChange}
                    label="Calcular volta ao ponto de origem"
                  />
                )}
              />          {/* Botão Calcular */}
              <Button
                type="submit"
                fullWidth
                loading={isCalculating}
                size="md"
              >
                Calcular Rota
              </Button>          {/* Resumo do Cálculo */}
              {calculatedRoute && currentFormData && (
                <Paper p="md" withBorder>
                  <Stack spacing="xs">
                    <Text size="sm" weight={600}>Resumo da Rota</Text>
                    <Divider />
                    <Group position="apart">
                      <Text size="sm" color="dimmed">Distância total:</Text>
                      <Text size="sm" weight={500}>
                        {calculatedRoute.totalDistance.toFixed(2)} km
                      </Text>
                    </Group>
                    <Group position="apart">
                      <Text size="sm" color="dimmed">Tempo estimado:</Text>
                      <Text size="sm" weight={500}>
                        {Math.round(calculatedRoute.estimatedTime)} min
                      </Text>
                    </Group>
                    <Group position="apart">
                      <Text size="sm" color="dimmed">Custo estimado:</Text>
                      <Text size="sm" weight={500}>
                        R$ {calculateCost(
                          calculatedRoute.totalDistance,
                          currentFormData.consumption,
                          currentFormData.fuelPrice
                        ).toFixed(2)}
                      </Text>
                    </Group>
                    <Group position="apart">
                      <Text size="sm" color="dimmed">Paradas:</Text>
                      <Text size="sm" weight={500}>
                        {currentFormData.destinations.length}
                      </Text>
                    </Group>
                  </Stack>
                </Paper>
              )}
            </Stack>
          </form>
        </Stack>
      </Paper>  <PreviousRoutesModal
        opened={modalOpened}
        onClose={() => setModalOpened(false)}
        onSelectRoute={onRouteSelected}
      />
    </>
  );
}