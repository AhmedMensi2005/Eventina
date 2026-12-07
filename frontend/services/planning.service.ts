
import api from "./api";

export interface ScheduleItem {
  id: number;
  eventId: number;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
}

export const planningService = {
  async getSchedule(eventId: number): Promise<ScheduleItem[]> {
    const response = await api.get<ScheduleItem[]>("/schedule", {
      params: { eventId },
    });

    return response.data;
  },
};
