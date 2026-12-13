"""Booking endpoints."""
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from . import services
from .models import Booking
from .serializers import BookingSerializer, BookTicketsSerializer


class BookTicketsView(APIView):
    """POST /api/events/:id/book  body: {"tickets": 2}"""

    permission_classes = [IsAuthenticated]

    def post(self, request, event_id):
        serializer = BookTicketsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        booking = services.book_tickets(
            user=request.user,
            event_id=event_id,
            tickets=serializer.validated_data["tickets"],
        )
        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


class MyBookingsView(generics.ListAPIView):
    """GET /api/bookings/me - the logged-in user's bookings, newest first."""

    permission_classes = [IsAuthenticated]
    serializer_class = BookingSerializer
    pagination_class = None

    def get_queryset(self):
        return Booking.objects.filter(user=self.request.user).select_related("event")


class CancelBookingView(APIView):
    """POST /api/bookings/:id/cancel - only the booking's owner may cancel."""

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        booking = services.cancel_booking(user=request.user, booking_id=pk)
        return Response(BookingSerializer(booking).data)
