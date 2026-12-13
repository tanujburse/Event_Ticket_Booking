from django.urls import re_path

from .views import AddSeatsView, EventDetailView, EventListCreateView, EventSearchView

# Mounted under ``api/``. Optional trailing slashes keep both URL styles working.
urlpatterns = [
    re_path(r"^events/?$", EventListCreateView.as_view(), name="event-list"),
    re_path(r"^events/search/?$", EventSearchView.as_view(), name="event-search"),
    re_path(r"^events/(?P<pk>\d+)/?$", EventDetailView.as_view(), name="event-detail"),
    re_path(r"^events/(?P<pk>\d+)/add-seats/?$", AddSeatsView.as_view(), name="event-add-seats"),
]
