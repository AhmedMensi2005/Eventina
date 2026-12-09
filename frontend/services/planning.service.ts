import api from "./api";

export interface ScheduleInput {
  title: string;
  description: string | null;
  startsAt: string;
  endsAt: string;
}

export interface ScheduleItem extends ScheduleInput {
  id: number;
  eventId: number;
}

function scheduleUrl(eventId: number) {
  return `/api/events/${eventId}/schedule`;
}

export const planningService = {
  // Published public events: open to visitors who are not signed in.
  async getPublicSchedule(eventId: number, signal?: AbortSignal) {
    return (await api.get<ScheduleItem[]>(`/api/events/available/${eventId}/schedule`, { signal })).data;
  },

  async getSchedule(eventId: number, signal?: AbortSignal) {
    return (await api.get<ScheduleItem[]>(scheduleUrl(eventId), { signal })).data;
  },

  async create(eventId: number, input: ScheduleInput) {
    return (await api.post<ScheduleItem>(scheduleUrl(eventId), input)).data;
  },

  async update(eventId: number, itemId: number, input: ScheduleInput) {
    return (await api.put<ScheduleItem>(`${scheduleUrl(eventId)}/${itemId}`, input)).data;
  },
};
