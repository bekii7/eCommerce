import { useEffect } from "react";
<<<<<<< HEAD
import { useNavigate, Outlet, Link, useLocation } from "react-router-dom";
=======
import { useNavigate, Outlet, Link } from "react-router-dom";
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f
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
  const { user, authenticated, loading, verifying, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!authenticated && !verifying) {
      navigate("/sign-in");
    }
  }, [authenticated, navigate, verifying]);

  const handleLogout = async () => {
    const { error } = await signOut();
    if (!error) {
      navigate("/sign-in");
    } else {
      console.error("Logout failed:", error);
    }
  };

  if (!authenticated || loading) return <Loading />;

  return (
    <div className="min-h-screen bg-gray-50">
<<<<<<< HEAD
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
=======
      <header className="flex items-center justify-between px-6 py-4 bg-white border-b">
        <Link to={"/"} className="text-lg font-semibold text-orange-600">
          Harifwear Admin
        </Link>
        <div className="flex flex-col items-center gap-4 text-sm text-gray-600 sm:flex-row">
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f
          <span>{user?.email}</span>
          <button
            onClick={handleLogout}
            className="px-3 py-1 font-semibold text-white bg-orange-600 rounded cursor-pointer md:font-medium hover:bg-orange-500"
          >
            Log out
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
