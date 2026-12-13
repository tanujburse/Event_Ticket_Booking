"""Business-rule violations, rendered by DRF as ``{"detail": "..."}`` / HTTP 400."""
from rest_framework import status
from rest_framework.exceptions import APIException


class BusinessRuleViolation(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "This action is not allowed."
    default_code = "business_rule_violation"


class EventAlreadyStarted(BusinessRuleViolation):
    default_detail = "This event has already started and can no longer be booked."
    default_code = "event_started"


class SoldOut(BusinessRuleViolation):
    default_detail = "This event is sold out."
    default_code = "sold_out"


class InsufficientSeats(BusinessRuleViolation):
    default_code = "insufficient_seats"

    def __init__(self, seats_available):
        noun = "seat" if seats_available == 1 else "seats"
        super().__init__(f"Only {seats_available} {noun} available. Choose fewer tickets.")


class BookingAlreadyCancelled(BusinessRuleViolation):
    default_detail = "This booking has already been cancelled."
    default_code = "already_cancelled"


class CancellationClosed(BusinessRuleViolation):
    default_detail = "Bookings cannot be cancelled after the event has started."
    default_code = "cancellation_closed"
