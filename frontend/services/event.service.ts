
import api from "./api";
import type { Event } from "@/types/event";

const EVENT_ENDPOINT = "/events";

export const eventService = {
  // Get all events
  async getAllEvents(): Promise<Event[]> {
    const response = await api.get<Event[]>(EVENT_ENDPOINT);
    return response.data;
  },

  // Get an event by its ID
  async getEventById(id: number): Promise<Event> {
    const response = await api.get<Event>(
      `${EVENT_ENDPOINT}/${id}`
    );

    return response.data;
  },

  // Create a new event
  async createEvent(data: Omit<Event, "id">): Promise<Event> {
    const response = await api.post<Event>(
      EVENT_ENDPOINT,
      data
    );

    return response.data;
  },

  // Update an existing event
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

  // Delete an event
  async deleteEvent(id: number): Promise<void> {
    await api.delete(`${EVENT_ENDPOINT}/${id}`);
  },
};
