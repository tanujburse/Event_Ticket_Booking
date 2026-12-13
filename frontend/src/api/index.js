import { request } from "./client";

export const authApi = {
  register: (body) => request("/api/auth/register", { method: "POST", body, auth: false }),
  login: (body) => request("/api/auth/login", { method: "POST", body, auth: false }),
  me: () => request("/api/auth/me"),
};

export const eventsApi = {
  list: (params) => request("/api/events", { params }),
  search: (params) => request("/api/events/search", { params }),
  get: (id) => request(`/api/events/${id}`),
  create: (body) => request("/api/events", { method: "POST", body }),
  update: (id, body) => request(`/api/events/${id}`, { method: "PUT", body }),
  remove: (id) => request(`/api/events/${id}`, { method: "DELETE" }),
  addSeats: (id, seats) => request(`/api/events/${id}/add-seats`, { method: "POST", body: { seats } }),
  book: (id, tickets) => request(`/api/events/${id}/book`, { method: "POST", body: { tickets } }),
};

export const bookingsApi = {
  mine: () => request("/api/bookings/me"),
  cancel: (id) => request(`/api/bookings/${id}/cancel`, { method: "POST" }),
};
