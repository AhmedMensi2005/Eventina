
import api from "./api";
import type { Event } from "@/types/event";

const EVENT_ENDPOINT = "/events";

export const eventService = {
  // Récupérer tous les événements
  async getAll(): Promise<Event[]> {
    const response = await api.get<Event[]>(EVENT_ENDPOINT);
    return response.data;
  },

  // Récupérer un événement par son ID
  async getById(id: number): Promise<Event> {
    const response = await api.get<Event>(
      `${EVENT_ENDPOINT}/${id}`
    );
    return response.data;
  },

  // Créer un événement
  async create(data: Omit<Event, "id">): Promise<Event> {
    const response = await api.post<Event>(
      EVENT_ENDPOINT,
      data
    );
    return response.data;
  },

  // Modifier un événement
  async update(
    id: number,
    data: Partial<Omit<Event, "id">>
  ): Promise<Event> {
    const response = await api.put<Event>(
      `${EVENT_ENDPOINT}/${id}`,
      data
    );
    return response.data;
  },

  // Supprimer un événement
  async delete(id: number): Promise<void> {
    await api.delete(`${EVENT_ENDPOINT}/${id}`);
  },
};
