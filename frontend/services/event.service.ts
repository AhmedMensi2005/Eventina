
import axios from "axios";
import api from "./api";
import type { Event, EventStatus } from "@/types/event";

const EVENT_ENDPOINT = "/api/events";

export type EventSearchParams = {
  search?: string;
  category?: string;
  status?: EventStatus;
  dateFrom?: string;
  dateTo?: string;
  endsBefore?: string;
};

export const eventService = {
  // Récupérer tous les événements
  async getAllEvents(): Promise<Event[]> {
    const response = await api.get<Event[]>(EVENT_ENDPOINT);
    return response.data;
  },

  async getAvailableEvents(): Promise<Event[]> {
    const endpoint = `${EVENT_ENDPOINT}/available`;
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        const response = await api.get<Event[]>(endpoint);
        return response.data;
      } catch (error) {
        const isTransientNetworkError = axios.isAxiosError(error) && !error.response;
        if (!isTransientNetworkError || attempt === maxAttempts) {
          throw error;
        }

        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }

    return [];
  },

  // Rechercher des événements avec des critères transmis dans l'URL
  async searchEvents(criteria: EventSearchParams = {}): Promise<Event[]> {
    try {
      const response = await api.get<Event[]>(`${EVENT_ENDPOINT}/search`, {
        params: criteria,
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const responseBody = error.response?.data;
        const responseText = typeof responseBody === "string"
          ? responseBody
          : JSON.stringify(responseBody);
        console.error(
          `Échec de GET /events/search | status=${error.response?.status ?? "indisponible"} | url=${error.config?.url ?? "indisponible"} | params=${JSON.stringify(error.config?.params ?? {})} | response=${responseText ?? "indisponible"}`
        );
      }
      throw error;
    }
  },

  // Récupérer un événement par son ID
  async getEventById(id: number): Promise<Event> {
    const response = await api.get<Event>(
      `${EVENT_ENDPOINT}/${id}`
    );
    return response.data;
  },

  async getAvailableEventById(id: number): Promise<Event> {
    const response = await api.get<Event>(
      `${EVENT_ENDPOINT}/available/${id}`
    );
    return response.data;
  },

  // Créer un événement
  async createEvent(data: Omit<Event, "id">): Promise<Event> {
    const response = await api.post<Event>(
      EVENT_ENDPOINT,
      data
    );
    return response.data;
  },

  // Modifier un événement
  async updateEvent(
    id: number,
    data: Omit<Event, "id">
  ): Promise<Event> {
    const response = await api.put<Event>(
      `${EVENT_ENDPOINT}/${id}`,
      data
    );
    return response.data;
  },

  // Supprimer un événement
  async deleteEvent(id: number): Promise<void> {
    await api.delete(`${EVENT_ENDPOINT}/${id}`);
  },
};
