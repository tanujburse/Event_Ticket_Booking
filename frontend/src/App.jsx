import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import { PublicOnly, RequireAdmin, RequireAuth } from "./components/RouteGuards.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import EventDetail from "./pages/EventDetail.jsx";
import EventEditor from "./pages/EventEditor.jsx";
import Events from "./pages/Events.jsx";
import Login from "./pages/Login.jsx";
import MyBookings from "./pages/MyBookings.jsx";
import NotFound from "./pages/NotFound.jsx";
import Register from "./pages/Register.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
      <Route path="/register" element={<PublicOnly><Register /></PublicOnly>} />

      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route index element={<Events />} />
        <Route path="events/:id" element={<EventDetail />} />
        <Route path="bookings" element={<MyBookings />} />
        <Route element={<RequireAdmin />}>
          <Route path="admin" element={<AdminDashboard />} />
          <Route path="admin/events/new" element={<EventEditor />} />
          <Route path="admin/events/:id/edit" element={<EventEditor />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
