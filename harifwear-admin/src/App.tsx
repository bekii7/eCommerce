import {
  Route,
  createBrowserRouter,
  createRoutesFromElements,
  RouterProvider,
} from "react-router-dom";
import AuthLayout from "@/layouts/AuthLayout";
import AdminLayout from "@/layouts/AdminLayout";
import SignIn from "@/pages/auth/SignIn";
import Dashboard from "@/pages/admin/Dashboard";
import RootLayout from "@/layouts/RootLayout";
import NotFound from "@/pages/NotFound";

<<<<<<< HEAD
import Custom_order from "./pages/custom_order/Custom_order";
import OrdersStatus from "./pages/order_status/OrderStatus";
import Regular_Orders from "./pages/regular_order/Regular_Orders";
import UsersManagement from "./pages/users/UsersManagement";
=======
import Orders from "@/pages/admin/Orders";
import RegularOrderDetail from "./pages/admin/RegularOrderDetail";
import CustomOrderDetail from "./pages/admin/CustomOrderDetail";
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f

function App() {
  const router = createBrowserRouter(
    createRoutesFromElements(
      <Route path="/" element={<RootLayout />}>
        <Route path="/" element={<AuthLayout />}>
          <Route path="/sign-in" element={<SignIn />} />
        </Route>

        <Route path="/" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
<<<<<<< HEAD
          <Route path="/normal_orders" element={<Regular_Orders />} />
          <Route path="/custom_orders" element={<Custom_order />} />
          <Route path="/order_status" element={<OrdersStatus />} />
          <Route path="/users" element={<UsersManagement />} />
=======
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:id" element={<RegularOrderDetail />} />
          <Route path="/orders/custom/:id" element={<CustomOrderDetail />} />
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    )
  );
  return <RouterProvider router={router} />;
}

export default App;
