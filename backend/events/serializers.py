"""Event serializers."""
import re

from rest_framework import serializers

from .models import Event

_CODE_PATTERN = re.compile(r"^[A-Za-z0-9_-]+$")


class EventSerializer(serializers.ModelSerializer):
    ticket_price = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=0)
    seats_available = serializers.IntegerField(min_value=0)
    has_started = serializers.BooleanField(read_only=True)
    is_sold_out = serializers.BooleanField(read_only=True)

    class Meta:
        model = Event
        fields = [
            "id",
            "code",
            "name",
            "venue",
            "category",
            "description",
            "starts_at",
            "ticket_price",
            "seats_available",
            "has_started",
            "is_sold_out",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]
        # Uniqueness is checked case-insensitively in ``validate_code`` instead.
        extra_kwargs = {"code": {"validators": []}}

    def validate_code(self, value):
        """Normalise the code and reject duplicates (case-insensitive)."""
        code = value.strip().upper()
        if not _CODE_PATTERN.match(code):
            raise serializers.ValidationError(
                "Use only letters, numbers, hyphens and underscores."
            )
        duplicates = Event.objects.filter(code__iexact=code)
        if self.instance is not None:
            duplicates = duplicates.exclude(pk=self.instance.pk)
        if duplicates.exists():
            raise serializers.ValidationError(
                f"An event with the code '{code}' already exists."
            )
        return code


class AddSeatsSerializer(serializers.Serializer):
    seats = serializers.IntegerField(
        min_value=1,
        max_value=1_000_000,
        error_messages={
            "required": "Number of seats is required.",
            "invalid": "Seats must be a whole number.",
            "min_value": "Add at least 1 seat.",
            "max_value": "That is too many seats to add at once.",
        },
    )
