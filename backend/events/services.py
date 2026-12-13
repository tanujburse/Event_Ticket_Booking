"""Event business operations."""
from django.db import transaction
from django.db.models import F
from django.utils import timezone
from rest_framework.exceptions import NotFound

from .models import Event


@transaction.atomic
def add_seats(event_id, seats):
    """Atomically add ``seats`` to an event's inventory and return the event."""
    updated = Event.objects.filter(pk=event_id).update(
        seats_available=F("seats_available") + seats,
        updated_at=timezone.now(),
    )
    if not updated:
        raise NotFound("Event not found.")
    return Event.objects.get(pk=event_id)
