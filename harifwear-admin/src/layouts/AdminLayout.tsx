import { useEffect } from "react";
import { useNavigate, Outlet, Link, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import Loading from "@/components/Loading";

const NAV_LINKS = [
  { to: "/", label: "Dashboard" },
  { to: "/normal_orders", label: "Normal Orders" },
  { to: "/custom_orders", label: "Custom Orders" },
  { to: "/order_status", label: "Order Status" },
  { to: "/users", label: "Users" },
];

const AdminLayout = () => {
  const { user, authenticated, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!loading && !authenticated) {
      navigate("/sign-in");
    }
  }, [authenticated, loading, navigate]);

  const handleLogout = async () => {
    const { error } = await signOut();
    if (!error) {
      navigate("/sign-in");
    } else {
      console.error("Logout failed:", error);
    }
  };

  if (loading || !authenticated) return <Loading />;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 bg-white border-b">
        <div className="flex items-center gap-6">
          <Link to="/" className="text-lg font-bold text-orange-600">
            Harifwear Admin
          </Link>
          <nav className="flex flex-wrap items-center gap-3 text-sm">
            {NAV_LINKS.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                    active
                      ? "bg-orange-100 text-orange-700"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-4 text-sm text-gray-600">
          <span>{user?.email}</span>
          <button
            onClick={handleLogout}
            className="px-3 py-1 text-white bg-orange-600 rounded hover:bg-orange-500 cursor-pointer"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="p-6 max-w-6xl mx-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
