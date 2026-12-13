"""Booking model."""
from django.conf import settings
from django.db import models


class Booking(models.Model):
    """A user's reservation of tickets for an event.

    ``unit_price`` snapshots the event's ticket price when the booking was made
    so later price changes never alter what the customer was charged.
    """

    class Status(models.TextChoices):
        CONFIRMED = "confirmed", "Confirmed"
        CANCELLED = "cancelled", "Cancelled"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="bookings"
    )
    event = models.ForeignKey(
        "events.Event", on_delete=models.CASCADE, related_name="bookings"
    )
    tickets = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    total_price = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.CONFIRMED
    )
    booked_at = models.DateTimeField(auto_now_add=True)
    cancelled_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        ordering = ["-booked_at", "-id"]

    def __str__(self):
        return f"Booking #{self.pk} ({self.user} x{self.tickets} for {self.event})"

    @property
    def can_cancel(self):
        """A booking can be cancelled while confirmed and before the event starts."""
        return self.status == self.Status.CONFIRMED and not self.event.has_started
