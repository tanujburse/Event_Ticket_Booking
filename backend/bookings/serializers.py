"""Booking serializers."""
from rest_framework import serializers

from events.serializers import EventSerializer

from .models import Booking


class BookTicketsSerializer(serializers.Serializer):
    """Validates the request body of ``POST /api/events/:id/book``."""

    tickets = serializers.IntegerField(
        min_value=1,
        error_messages={
            "required": "Number of tickets is required.",
            "null": "Number of tickets is required.",
            "invalid": "Number of tickets must be a whole number.",
            "min_value": "You must book at least 1 ticket.",
        },
    )


class BookingSerializer(serializers.ModelSerializer):
    event = EventSerializer(read_only=True)
    can_cancel = serializers.BooleanField(read_only=True)

    class Meta:
        model = Booking
        fields = [
            "id",
            "event",
            "tickets",
            "unit_price",
            "total_price",
            "status",
            "booked_at",
            "cancelled_at",
            "can_cancel",
        ]
        read_only_fields = fields
