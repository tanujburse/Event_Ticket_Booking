"""Event model."""
from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone


class Category(models.TextChoices):
    CONCERT = "concert", "Concert"
    CONFERENCE = "conference", "Conference"
    SPORTS = "sports", "Sports"
    THEATRE = "theatre", "Theatre"


class Event(models.Model):
    """A bookable event.

    ``seats_available`` is the live inventory: bookings decrement it and
    cancellations give it back (see ``bookings.services``).
    """

    code = models.CharField(max_length=30, unique=True)
    name = models.CharField(max_length=200)
    venue = models.CharField(max_length=200)
    category = models.CharField(max_length=20, choices=Category.choices)
    description = models.TextField(blank=True)
    starts_at = models.DateTimeField()
    ticket_price = models.DecimalField(
        max_digits=10, decimal_places=2, validators=[MinValueValidator(0)]
    )
    seats_available = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["starts_at", "id"]

    def __str__(self):
        return f"{self.code} - {self.name}"

    @property
    def has_started(self):
        """True once the event's start time has passed."""
        return self.starts_at <= timezone.now()

    @property
    def is_sold_out(self):
        return self.seats_available <= 0
