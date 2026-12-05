import { lazy, Suspense } from "react";
import {
  Navigate,
  Outlet,
  RouterProvider,
  createBrowserRouter,
} from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import Home from "../pages/HomePage";
import ProtectRoute from "../components/auth/ProtectedRoute";
import RoleRoute from "../components/auth/RoleRoute";
import { LoaderSpinner } from "../components/ui/LoaderSpinner";

const DashboardLayout = lazy(() => import("../layouts/DashboardLayout"));
const AllTours = lazy(() => import("../features/tours/pages/AllTours"));
const ToursDetails = lazy(() => import("../features/tours/pages/TourDetails"));
const ProfileSettingsPage = lazy(
  () => import("../features/profile/pages/ProfileSettingsPage"),
);
const Favorites = lazy(() =>
  import("../features/favorites/pages/FavoritesPage").then((m) => ({
    default: m.Favorites,
  })),
);
const MyBookingsPage = lazy(
  () => import("../features/bookings/pages/MyBookingsPage"),
);
const NotificationsPage = lazy(
  () => import("../features/notifications/pages/NotificationsPage"),
);
const AdminDashboard = lazy(
  () => import("../features/admin/pages/AdminDashboard"),
);
const AdminToursList = lazy(
  () => import("../features/admin/pages/AdminToursList"),
);
const AdminTourForm = lazy(
  () => import("../features/admin/pages/AdminTourForm"),
);
const AdminBookingsList = lazy(
  () => import("../features/admin/pages/AdminBookingsList"),
);
const BookingPage = lazy(() =>
  import("../features/bookings/pages/BookingPage").then((m) => ({
    default: m.BookingPage,
  })),
);
const BookingSuccessPage = lazy(() =>
  import("../features/bookings/pages/BookingSuccessPage").then((m) => ({
    default: m.BookingSuccessPage,
  })),
);
const LoginPage = lazy(() =>
  import("../features/auth/pages/Login").then((m) => ({
    default: m.LoginPage,
  })),
);
const SignupPage = lazy(() =>
  import("../features/auth/pages/Signup").then((m) => ({
    default: m.SignupPage,
  })),
);
const ForgotPassword = lazy(
  () => import("../features/auth/pages/ForgotPassword"),
);
const ResetPassword = lazy(
  () => import("../features/auth/pages/ResetPassword"),
);
const NotFound = lazy(() => import("../pages/NotFound"));

const router = createBrowserRouter([
  // Public site
  {
    path: "/",
    element: <MainLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: "tours", element: <AllTours /> },
      { path: "tours/:tourId", element: <ToursDetails /> },
    ],
  },

 
  {
    element: (
      <ProtectRoute>
        <DashboardLayout />
      </ProtectRoute>
    ),
    children: [
      {
        path: "profile",
        element: <Navigate to="/profile/settings" replace />,
      },
      { path: "profile/settings", element: <ProfileSettingsPage /> },
      { path: "profile/favorites", element: <Favorites /> },
      { path: "profile/bookings", element: <MyBookingsPage /> },
      { path: "profile/notifications", element: <NotificationsPage /> },

      {
        path: "admin",
        element: (
          <RoleRoute allowedRoles={["admin", "lead-guide"]}>
            <Outlet />
          </RoleRoute>
        ),
        children: [
          {
            index: true,
            element: (
              <RoleRoute allowedRoles={["admin"]}>
                <AdminDashboard />
              </RoleRoute>
            ),
          },
          { path: "tours", element: <AdminToursList /> },
          { path: "tours/new", element: <AdminTourForm /> },
          { path: "tours/:tourId/edit", element: <AdminTourForm /> },
          { path: "bookings", element: <AdminBookingsList /> },
        ],
      },
    ],
  },

  
  { path: "favorites", element: <Navigate to="/profile/favorites" replace /> },

 
  {
    path: "booking/:tourId",
    element: (
      <ProtectRoute>
        <BookingPage />
      </ProtectRoute>
    ),
  },
  {
    path: "bookings/success",
    element: (
      <ProtectRoute>
        <BookingSuccessPage />
      </ProtectRoute>
    ),
  },

  // Auth pages
  { path: "login", element: <LoginPage /> },
  { path: "signup", element: <SignupPage /> },
  { path: "forgot-password", element: <ForgotPassword /> },
  { path: "resetPassword/:token", element: <ResetPassword /> },

  { path: "*", element: <NotFound /> },
]);

const AppRouter = () => {
  return (
    <Suspense fallback={<LoaderSpinner />}>
      <RouterProvider router={router} />
    </Suspense>
  );
};

export default AppRouter;
