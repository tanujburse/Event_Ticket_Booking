from django.urls import re_path

from .views import BookTicketsView, CancelBookingView, MyBookingsView

# Mounted under ``api/``.
urlpatterns = [
    re_path(r"^events/(?P<event_id>\d+)/book/?$", BookTicketsView.as_view(), name="event-book"),
    re_path(r"^bookings/me/?$", MyBookingsView.as_view(), name="my-bookings"),
    re_path(r"^bookings/(?P<pk>\d+)/cancel/?$", CancelBookingView.as_view(), name="booking-cancel"),
]
