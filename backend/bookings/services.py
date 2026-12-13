"""Booking business logic.

Both operations run inside a database transaction. Seat inventory is changed
with conditional ``UPDATE`` statements rather than read-modify-write, so two
people booking the last seats at the same moment can never oversell an event.
"""
from django.db import transaction
from django.db.models import F
from django.utils import timezone
from rest_framework.exceptions import NotFound, PermissionDenied

from events.models import Event

from .exceptions import (
    BookingAlreadyCancelled,
    CancellationClosed,
    EventAlreadyStarted,
    InsufficientSeats,
    SoldOut,
)
from .models import Booking


@transaction.atomic
def book_tickets(*, user, event_id, tickets):
    """Reserve ``tickets`` seats for ``user``; returns the new confirmed booking.

    ``tickets`` must already be a validated integer >= 1.
    """
    try:
        event = Event.objects.select_for_update().get(pk=event_id)
    except Event.DoesNotExist:
        raise NotFound("Event not found.")

    if event.has_started:
        raise EventAlreadyStarted()
    if event.seats_available <= 0:
        raise SoldOut()
    if tickets > event.seats_available:
        raise InsufficientSeats(event.seats_available)

    # Atomic guard: only succeeds while enough seats remain.
    updated = Event.objects.filter(
        pk=event.pk, seats_available__gte=tickets
    ).update(seats_available=F("seats_available") - tickets)
    if not updated:
        event.refresh_from_db()
        raise InsufficientSeats(event.seats_available)

    event.refresh_from_db()
    return Booking.objects.create(
        user=user,
        event=event,
        tickets=tickets,
        unit_price=event.ticket_price,
        total_price=event.ticket_price * tickets,
        status=Booking.Status.CONFIRMED,
    )


@transaction.atomic
def cancel_booking(*, user, booking_id):
    """Cancel ``user``'s booking and return its tickets to the event."""
    try:
        booking = Booking.objects.select_related("event").get(pk=booking_id)
    except Booking.DoesNotExist:
        raise NotFound("Booking not found.")

    if booking.user_id != user.pk:
        raise PermissionDenied("You can only cancel your own bookings.")
    if booking.status == Booking.Status.CANCELLED:
        raise BookingAlreadyCancelled()
    if booking.event.has_started:
        raise CancellationClosed()

    # Atomic guard: only one concurrent request can flip confirmed -> cancelled,
    # so seats are never returned twice.
    flipped = Booking.objects.filter(
        pk=booking.pk, status=Booking.Status.CONFIRMED
    ).update(status=Booking.Status.CANCELLED, cancelled_at=timezone.now())
    if not flipped:
        raise BookingAlreadyCancelled()

    Event.objects.filter(pk=booking.event_id).update(
        seats_available=F("seats_available") + booking.tickets
    )
    return Booking.objects.select_related("event").get(pk=booking.pk)
