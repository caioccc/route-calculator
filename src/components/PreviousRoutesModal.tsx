/* eslint-disable @typescript-eslint/no-unused-vars */
import { SavedRoute } from '@/types';
import { storage } from '@/utils/storage';
import { ActionIcon, Group, Modal, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconEye, IconTrash } from '@tabler/icons-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { DataTable } from 'mantine-datatable';
import { useEffect, useState } from 'react';

interface Props {
  opened: boolean;
  onClose: () => void;
  onSelectRoute: (route: SavedRoute) => void;
}

export default function PreviousRoutesModal({ opened, onClose, onSelectRoute }: Props) {
  const [routes, setRoutes] = useState<SavedRoute[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (opened) {
      loadRoutes();
    }
  }, [opened]);

  const loadRoutes = () => {
    setLoading(true);
    try {
      const savedRoutes = storage.getRoutes();
      // Ordenar por data (mais recente primeiro)
      savedRoutes.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      setRoutes(savedRoutes);
    } catch (error) {
      notifications.show({
        title: 'Erro',
        message: 'Erro ao carregar rotas salvas',
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id: string) => {
    const success = storage.deleteRoute(id);

    if (success) {
      notifications.show({
        title: 'Sucesso',
        message: 'Rota excluída com sucesso',
        color: 'green',
      });
      loadRoutes();
    } else {
      notifications.show({
        title: 'Erro',
        message: 'Erro ao excluir rota',
        color: 'red',
      });
    }
  };

  const handleView = (route: SavedRoute) => {
    onSelectRoute(route);
    onClose();
    notifications.show({
      title: 'Rota carregada',
      message: 'A rota foi exibida no mapa',
      color: 'blue',
    });
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Rotas Anteriores"
      size="xl"
    >
      {routes.length === 0 ? (
        <Text ta="center" color="dimmed" py="xl">
          Nenhuma rota salva ainda
        </Text>
      ) : (
        <DataTable
          withTableBorder
          borderRadius="sm"
          striped
          highlightOnHover
          records={routes}
          fetching={loading}
          columns={[
            {
              accessor: 'name',
              title: 'Nome',
              width: 200,
              ellipsis: true,
            },
            {
              accessor: 'createdAt',
              title: 'Data',
              width: 150,
              render: (route) => format(route.createdAt, 'dd/MM/yyyy HH:mm', { locale: ptBR }),
            },
            {
              accessor: 'destinations',
              title: 'Paradas',
              width: 80,
              textAlign: 'center',
              render: (route) => route.destinations.length,
            },
            {
              accessor: 'totalDistance',
              title: 'Distância',
              width: 100,
              textAlign: 'right',
              render: (route) => `${route.totalDistance.toFixed(2)} km`,
            },
            {
              accessor: 'estimatedCost',
              title: 'Custo',
              width: 100,
              textAlign: 'right',
              render: (route) => `R$ ${route.estimatedCost.toFixed(2)}`,
            },
            {
              accessor: 'actions',
              title: 'Ações',
              width: 100,
              textAlign: 'center',
              render: (route) => (
                <Group gap={4} justify="center" wrap="nowrap">
                  <ActionIcon
                    color="blue"
                    variant="light"
                    onClick={() => handleView(route)}
                    title="Visualizar no mapa"
                  >
                    <IconEye size={16} />
                  </ActionIcon>
                  <ActionIcon
                    color="red"
                    variant="light"
                    onClick={() => handleDelete(route.id)}
                    title="Excluir rota"
                  >
                    <IconTrash size={16} />
                  </ActionIcon>
                </Group>
              ),
            },
          ]}
        />
      )}
    </Modal>
  );
}