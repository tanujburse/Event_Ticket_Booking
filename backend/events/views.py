"""Event endpoints."""
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdmin

from . import services
from .filters import filter_events
from .models import Event
from .serializers import AddSeatsSerializer, EventSerializer


class AdminWritesMixin:
    """Any authenticated user may read; only administrators may write."""

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [IsAuthenticated()]
        return [IsAdmin()]


class EventQuerysetMixin:
    serializer_class = EventSerializer
    pagination_class = None

    def get_queryset(self):
        user = self.request.user
        # Only administrators may look at events that have already started.
        include_past = (
            user.is_authenticated
            and user.is_staff
            and self.request.query_params.get("include_past") == "true"
        )
        return filter_events(
            Event.objects.all(), self.request.query_params, include_past=include_past
        )


class EventListCreateView(AdminWritesMixin, EventQuerysetMixin, generics.ListCreateAPIView):
    """GET /api/events (upcoming events) and POST /api/events (admin only)."""


class EventSearchView(EventQuerysetMixin, generics.ListAPIView):
    """GET /api/events/search - search upcoming events with filters."""

    permission_classes = [IsAuthenticated]


class EventDetailView(AdminWritesMixin, generics.RetrieveUpdateDestroyAPIView):
    """GET /api/events/:id, PUT/PATCH (admin), DELETE (admin)."""

    queryset = Event.objects.all()
    serializer_class = EventSerializer


class AddSeatsView(APIView):
    """POST /api/events/:id/add-seats - admin only."""

    permission_classes = [IsAdmin]

    def post(self, request, pk):
        serializer = AddSeatsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = services.add_seats(pk, serializer.validated_data["seats"])
        return Response(EventSerializer(event).data)
