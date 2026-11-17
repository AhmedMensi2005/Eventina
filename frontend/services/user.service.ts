import api from "./api";

export interface User {
  id: number;
  name: string;
  last_name: string;
  email: string;
}

export const getEvents = async (): Promise<User[]> => {
    const response = await api.get<User[]>("/Users");
    return response.data;
};