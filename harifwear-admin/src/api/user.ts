import { api } from "@/api";
import { AdminUserItem } from "@/libs/Interface";

export const getAllUsers = async (): Promise<AdminUserItem[]> => {
  const { data } = await api.get<AdminUserItem[]>("/api/admin/users");
  return data;
};

export const getUserInfo = (userId: string) =>
  api.get<AdminUserItem>(`/api/admin/user/${userId}`);

export const updateUserRole = (userId: string, role: "admin" | "customer") =>
  api.patch(`/api/admin/user/${userId}/role`, { role });
