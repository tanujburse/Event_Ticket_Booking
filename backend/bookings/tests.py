"""Tests for booking tickets, viewing bookings and cancelling them."""
from datetime import timedelta
from decimal import Decimal

from django.utils import timezone
from rest_framework.test import APITestCase

from bookings.models import Booking
from config.factories import make_event, make_user
from events.models import Event


class BookingTestCase(APITestCase):
    def setUp(self):
        self.alice = make_user("alice")
        self.bob = make_user("bob")
        self.event = make_event(seats_available=10, ticket_price=Decimal("500.00"))
        self.client.force_authenticate(self.alice)

    def book(self, tickets, event=None):
        event = event or self.event
        return self.client.post(f"/api/events/{event.id}/book", {"tickets": tickets})

    def seats(self, event=None):
        event = event or self.event
        return Event.objects.get(pk=event.pk).seats_available


class BookTicketsTests(BookingTestCase):
    def test_successful_booking_is_recorded_and_seats_decrease(self):
        response = self.book(2)
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(self.seats(), 8)

        booking = Booking.objects.get()
        self.assertEqual(booking.user, self.alice)
        self.assertEqual(booking.event, self.event)
        self.assertEqual(booking.tickets, 2)
        self.assertEqual(booking.unit_price, Decimal("500.00"))
        self.assertEqual(booking.total_price, Decimal("1000.00"))
        self.assertEqual(booking.status, Booking.Status.CONFIRMED)
        self.assertIsNotNone(booking.booked_at)

        self.assertEqual(Decimal(response.data["total_price"]), Decimal("1000.00"))
        self.assertEqual(response.data["status"], "confirmed")
        self.assertEqual(response.data["event"]["seats_available"], 8)
        self.assertTrue(response.data["can_cancel"])

    def test_total_uses_ticket_price_at_time_of_booking(self):
        self.book(2)
        Event.objects.filter(pk=self.event.pk).update(ticket_price=Decimal("900.00"))
        booking = Booking.objects.get()
        self.assertEqual(booking.total_price, Decimal("1000.00"))
        response = self.client.get("/api/bookings/me")
        self.assertEqual(Decimal(response.data[0]["total_price"]), Decimal("1000.00"))

    def test_can_book_all_remaining_seats_then_event_is_sold_out(self):
        self.assertEqual(self.book(10).status_code, 201)
        self.assertEqual(self.seats(), 0)
        response = self.book(1)
        self.assertEqual(response.status_code, 400)
        self.assertIn("sold out", response.data["detail"].lower())
        self.assertEqual(self.seats(), 0)

    def test_invalid_ticket_counts_are_rejected_and_seats_unchanged(self):
        for value in (0, -1, 1.5, "abc", True, None):
            with self.subTest(value=value):
                response = self.book(value)
                self.assertEqual(response.status_code, 400)
                self.assertIn("tickets", response.data)
        response = self.client.post(f"/api/events/{self.event.id}/book", {})
        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.seats(), 10)
        self.assertEqual(Booking.objects.count(), 0)

    def test_more_tickets_than_seats_is_rejected_and_seats_unchanged(self):
        response = self.book(11)
        self.assertEqual(response.status_code, 400)
        self.assertIn("10", response.data["detail"])
        self.assertEqual(self.seats(), 10)
        self.assertEqual(Booking.objects.count(), 0)

    def test_past_event_cannot_be_booked(self):
        past = make_event(starts_at=timezone.now() - timedelta(hours=1), seats_available=10)
        response = self.book(1, event=past)
        self.assertEqual(response.status_code, 400)
        self.assertIn("started", response.data["detail"].lower())
        self.assertEqual(self.seats(past), 10)
        self.assertEqual(Booking.objects.count(), 0)

    def test_unknown_event_is_404(self):
        response = self.client.post("/api/events/9999/book", {"tickets": 1})
        self.assertEqual(response.status_code, 404)

    def test_booking_requires_authentication(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.book(1).status_code, 401)
        self.assertEqual(self.seats(), 10)

    def test_multiple_users_share_the_same_inventory(self):
        self.book(4)
        self.client.force_authenticate(self.bob)
        self.assertEqual(self.book(6).status_code, 201)
        self.assertEqual(self.seats(), 0)
        self.assertEqual(self.book(1).status_code, 400)


class MyBookingsTests(BookingTestCase):
    def test_lists_only_the_current_users_bookings_newest_first(self):
        first = self.book(1).data["id"]
        second = self.book(2).data["id"]
        self.client.force_authenticate(self.bob)
        self.book(3)

        self.client.force_authenticate(self.alice)
        response = self.client.get("/api/bookings/me")
        self.assertEqual(response.status_code, 200)
        self.assertEqual([b["id"] for b in response.data], [second, first])
        self.assertEqual(response.data[0]["event"]["name"], self.event.name)

    def test_requires_authentication(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get("/api/bookings/me").status_code, 401)

    def test_can_cancel_flag_is_false_once_event_started(self):
        self.book(1)
        Event.objects.filter(pk=self.event.pk).update(starts_at=timezone.now() - timedelta(minutes=5))
        response = self.client.get("/api/bookings/me")
        self.assertFalse(response.data[0]["can_cancel"])


class CancelBookingTests(BookingTestCase):
    def setUp(self):
        super().setUp()
        self.booking_id = self.book(3).data["id"]
        self.url = f"/api/bookings/{self.booking_id}/cancel"

    def test_owner_can_cancel_and_seats_are_restored(self):
        self.assertEqual(self.seats(), 7)
        response = self.client.post(self.url)
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["status"], "cancelled")
        self.assertFalse(response.data["can_cancel"])
        self.assertEqual(self.seats(), 10)
        booking = Booking.objects.get(pk=self.booking_id)
        self.assertEqual(booking.status, Booking.Status.CANCELLED)
        self.assertIsNotNone(booking.cancelled_at)

    def test_booking_cannot_be_cancelled_twice(self):
        self.assertEqual(self.client.post(self.url).status_code, 200)
        response = self.client.post(self.url)
        self.assertEqual(response.status_code, 400)
        self.assertIn("already", response.data["detail"].lower())
        self.assertEqual(self.seats(), 10)  # seats are not returned a second time

    def test_other_users_cannot_cancel_the_booking(self):
        self.client.force_authenticate(self.bob)
        response = self.client.post(self.url)
        self.assertEqual(response.status_code, 403)
        self.assertEqual(Booking.objects.get(pk=self.booking_id).status, Booking.Status.CONFIRMED)
        self.assertEqual(self.seats(), 7)

    def test_admins_cannot_cancel_other_users_bookings(self):
        self.client.force_authenticate(make_user("boss", staff=True))
        self.assertEqual(self.client.post(self.url).status_code, 403)
        self.assertEqual(self.seats(), 7)

    def test_cannot_cancel_after_event_has_started(self):
        Event.objects.filter(pk=self.event.pk).update(starts_at=timezone.now() - timedelta(minutes=1))
        response = self.client.post(self.url)
        self.assertEqual(response.status_code, 400)
        self.assertIn("started", response.data["detail"].lower())
        self.assertEqual(Booking.objects.get(pk=self.booking_id).status, Booking.Status.CONFIRMED)
        self.assertEqual(self.seats(), 7)

    def test_unknown_booking_is_404(self):
        self.assertEqual(self.client.post("/api/bookings/9999/cancel").status_code, 404)

    def test_cancel_requires_authentication(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.post(self.url).status_code, 401)

    def test_freed_seats_can_be_booked_again(self):
        self.book(7)  # sold out
        self.assertEqual(self.seats(), 0)
        self.client.post(self.url)  # frees 3
        self.assertEqual(self.seats(), 3)
        self.assertEqual(self.book(3).status_code, 201)
