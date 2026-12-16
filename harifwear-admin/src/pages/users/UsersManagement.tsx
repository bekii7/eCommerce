import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAllUsers, updateUserRole } from "@/api/user";
import { useAuth } from "@/hooks/useAuth";

export default function UsersManagement() {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();

  const {
    data: users = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["admin-users"],
    queryFn: getAllUsers,
  });

  const roleMutation = useMutation({
    mutationFn: ({
      userId,
      role,
    }: {
      userId: string;
      role: "admin" | "customer";
    }) => updateUserRole(userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
  });

  if (isLoading) {
    return (
      <div className="p-6 text-center text-gray-500">Loading users...</div>
    );
  }

  if (isError) {
    return (
      <div className="p-6 text-center text-red-600">
        Failed to load users: {(error as Error)?.message || "Unknown error"}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">
        User Account Management
      </h1>

      <div className="overflow-x-auto bg-white border rounded-xl shadow-sm">
        <table className="w-full text-sm text-left text-gray-700">
          <thead className="text-xs text-gray-600 uppercase bg-gray-100 border-b">
            <tr>
              <th className="px-4 py-3">Full Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Username</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Gender</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.map((u) => {
              const isSelf = currentUser?.id === u.id;
              const nextRole = u.role === "admin" ? "customer" : "admin";

              return (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {u.fullName || "-"}
                  </td>
                  <td className="px-4 py-3 text-gray-800">{u.email}</td>
                  <td className="px-4 py-3">{u.username || "-"}</td>
                  <td className="px-4 py-3">{u.phone || "-"}</td>
                  <td className="px-4 py-3 capitalize">{u.gender || "-"}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${
                        u.role === "admin"
                          ? "bg-orange-100 text-orange-800"
                          : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      disabled={isSelf || roleMutation.isPending}
                      onClick={() =>
                        roleMutation.mutate({ userId: u.id, role: nextRole })
                      }
                      className="px-3 py-1 text-xs font-semibold text-orange-700 border border-orange-300 rounded hover:bg-orange-50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {isSelf
                        ? "Current Admin"
                        : `Make ${nextRole === "admin" ? "Admin" : "Customer"}`}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
