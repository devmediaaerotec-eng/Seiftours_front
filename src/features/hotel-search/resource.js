import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/http';

const BASE = '/admin/hotel-search';

/** Hôtels et villes MyGo (mis en cache 24 h par le serveur). */
export const useHotelCatalog = () =>
  useQuery({ queryKey: ['hotel-search', 'catalog'], queryFn: () => api(`${BASE}/catalog`), staleTime: 60 * 60 * 1000 });

/** Tarifs en direct : { checkIn, checkOut, rooms: [{ adults, childrenAges }], cityId? } */
export const useHotelSearch = () => useMutation({ mutationFn: (body) => api(BASE, { method: 'POST', body }) });
