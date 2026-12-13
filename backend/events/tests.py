"""Tests for event management, permissions, search and seat management."""
from datetime import timedelta
from decimal import Decimal

from django.utils import timezone
from rest_framework.test import APITestCase

from config.factories import make_event, make_user
from events.models import Category, Event


def event_payload(**overrides):
    data = {
        "code": "rock-2030",
        "name": "Rock Night",
        "venue": "Phoenix Arena",
        "category": "concert",
        "description": "Live bands all night.",
        "starts_at": (timezone.now() + timedelta(days=30)).isoformat(),
        "ticket_price": "799.50",
        "seats_available": 250,
    }
    data.update(overrides)
    return data


class EventApiTestCase(APITestCase):
    def setUp(self):
        self.admin = make_user("boss", staff=True)
        self.user = make_user("alice")

    def as_admin(self):
        self.client.force_authenticate(self.admin)

    def as_user(self):
        self.client.force_authenticate(self.user)


class CreateEventTests(EventApiTestCase):
    def test_admin_can_create_event(self):
        self.as_admin()
        response = self.client.post("/api/events", event_payload())
        self.assertEqual(response.status_code, 201, response.data)
        event = Event.objects.get(pk=response.data["id"])
        self.assertEqual(event.name, "Rock Night")
        self.assertEqual(event.ticket_price, Decimal("799.50"))
        self.assertEqual(event.seats_available, 250)

    def test_event_code_is_normalised_to_uppercase(self):
        self.as_admin()
        response = self.client.post("/api/events", event_payload(code="  rock-2030 "))
        self.assertEqual(response.data["code"], "ROCK-2030")

    def test_regular_user_cannot_create_event(self):
        self.as_user()
        response = self.client.post("/api/events", event_payload())
        self.assertEqual(response.status_code, 403)
        self.assertEqual(Event.objects.count(), 0)

    def test_anonymous_cannot_create_event(self):
        response = self.client.post("/api/events", event_payload())
        self.assertEqual(response.status_code, 401)

    def test_duplicate_event_code_is_rejected(self):
        make_event(code="ROCK-2030")
        self.as_admin()
        response = self.client.post("/api/events", event_payload(code="ROCK-2030"))
        self.assertEqual(response.status_code, 400)
        self.assertIn("code", response.data)
        self.assertEqual(Event.objects.count(), 1)

    def test_duplicate_event_code_is_case_insensitive(self):
        make_event(code="ROCK-2030")
        self.as_admin()
        response = self.client.post("/api/events", event_payload(code="rock-2030"))
        self.assertEqual(response.status_code, 400)
        self.assertIn("code", response.data)

    def test_invalid_values_are_rejected(self):
        self.as_admin()
        for field, value in [
            ("ticket_price", "-1"),
            ("seats_available", -5),
            ("category", "festival"),
            ("code", "has spaces"),
            ("name", ""),
        ]:
            with self.subTest(field=field):
                response = self.client.post("/api/events", event_payload(**{field: value}))
                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.data)

    def test_required_fields(self):
        self.as_admin()
        response = self.client.post("/api/events", {})
        self.assertEqual(response.status_code, 400)
        for field in ("code", "name", "venue", "category", "starts_at", "ticket_price"):
            self.assertIn(field, response.data)


class ListAndDetailTests(EventApiTestCase):
    def test_list_requires_authentication(self):
        self.assertEqual(self.client.get("/api/events").status_code, 401)

    def test_list_returns_only_upcoming_events_in_date_order(self):
        later = make_event(name="Later", starts_at=timezone.now() + timedelta(days=9))
        sooner = make_event(name="Sooner", starts_at=timezone.now() + timedelta(days=2))
        make_event(name="Past", starts_at=timezone.now() - timedelta(days=1))
        self.as_user()
        response = self.client.get("/api/events")
        self.assertEqual(response.status_code, 200)
        self.assertEqual([e["id"] for e in response.data], [sooner.id, later.id])

    def test_admin_can_include_past_events(self):
        make_event(name="Past", starts_at=timezone.now() - timedelta(days=1))
        make_event(name="Future")
        self.as_admin()
        response = self.client.get("/api/events", {"include_past": "true"})
        self.assertEqual(len(response.data), 2)

    def test_include_past_is_ignored_for_regular_users(self):
        make_event(name="Past", starts_at=timezone.now() - timedelta(days=1))
        make_event(name="Future")
        self.as_user()
        response = self.client.get("/api/events", {"include_past": "true"})
        self.assertEqual(len(response.data), 1)

    def test_event_exposes_sold_out_and_started_flags(self):
        make_event(seats_available=0)
        self.as_user()
        item = self.client.get("/api/events").data[0]
        self.assertTrue(item["is_sold_out"])
        self.assertFalse(item["has_started"])

    def test_retrieve_event(self):
        event = make_event()
        self.as_user()
        response = self.client.get(f"/api/events/{event.id}")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["code"], event.code)

    def test_retrieve_missing_event_is_404(self):
        self.as_user()
        self.assertEqual(self.client.get("/api/events/9999").status_code, 404)


class SearchTests(EventApiTestCase):
    def setUp(self):
        super().setUp()
        now = timezone.now()
        self.rock = make_event(
            name="Rock Night", venue="Phoenix Arena", category=Category.CONCERT,
            ticket_price=Decimal("100.00"), starts_at=now + timedelta(days=3),
        )
        self.tech = make_event(
            name="DevSummit", venue="Convention Centre", category=Category.CONFERENCE,
            ticket_price=Decimal("500.00"), starts_at=now + timedelta(days=10),
        )
        self.derby = make_event(
            name="City Derby", venue="Phoenix Stadium", category=Category.SPORTS,
            ticket_price=Decimal("1500.00"), starts_at=now + timedelta(days=20),
        )
        self.as_user()

    def ids(self, **params):
        response = self.client.get("/api/events/search", params)
        self.assertEqual(response.status_code, 200, response.data)
        return {e["id"] for e in response.data}

    def test_search_by_name(self):
        self.assertEqual(self.ids(name="rock"), {self.rock.id})

    def test_search_by_venue(self):
        self.assertEqual(self.ids(venue="phoenix"), {self.rock.id, self.derby.id})

    def test_free_text_query_matches_name_or_venue(self):
        self.assertEqual(self.ids(q="centre"), {self.tech.id})
        self.assertEqual(self.ids(q="derby"), {self.derby.id})

    def test_search_by_category(self):
        self.assertEqual(self.ids(category="sports"), {self.derby.id})

    def test_invalid_category_is_rejected(self):
        response = self.client.get("/api/events/search", {"category": "festival"})
        self.assertEqual(response.status_code, 400)

    def test_search_by_price_range(self):
        self.assertEqual(self.ids(min_price="200", max_price="1000"), {self.tech.id})
        self.assertEqual(self.ids(min_price="500"), {self.tech.id, self.derby.id})
        self.assertEqual(self.ids(max_price="100"), {self.rock.id})

    def test_invalid_price_is_rejected(self):
        response = self.client.get("/api/events/search", {"min_price": "cheap"})
        self.assertEqual(response.status_code, 400)

    def test_search_by_date_range(self):
        now = timezone.now()
        date_from = (now + timedelta(days=5)).date().isoformat()
        date_to = (now + timedelta(days=15)).date().isoformat()
        self.assertEqual(self.ids(date_from=date_from, date_to=date_to), {self.tech.id})
        self.assertEqual(self.ids(date_from=date_from), {self.tech.id, self.derby.id})
        self.assertEqual(self.ids(date_to=date_to), {self.rock.id, self.tech.id})

    def test_search_by_datetime_range(self):
        start = (timezone.now() + timedelta(days=9)).isoformat()
        end = (timezone.now() + timedelta(days=11)).isoformat()
        self.assertEqual(self.ids(date_from=start, date_to=end), {self.tech.id})

    def test_invalid_date_is_rejected(self):
        response = self.client.get("/api/events/search", {"date_from": "tomorrow"})
        self.assertEqual(response.status_code, 400)

    def test_filters_combine(self):
        self.assertEqual(self.ids(venue="phoenix", max_price="500"), {self.rock.id})

    def test_search_excludes_past_events(self):
        make_event(name="Rock Retro", starts_at=timezone.now() - timedelta(days=2))
        self.assertEqual(self.ids(name="rock"), {self.rock.id})

    def test_list_endpoint_accepts_the_same_filters(self):
        response = self.client.get("/api/events", {"category": "conference"})
        self.assertEqual([e["id"] for e in response.data], [self.tech.id])

    def test_search_requires_authentication(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get("/api/events/search").status_code, 401)


class UpdateAndDeleteTests(EventApiTestCase):
    def setUp(self):
        super().setUp()
        self.event = make_event(code="KEEP-1", name="Old name")

    def test_admin_can_update_event(self):
        self.as_admin()
        response = self.client.put(
            f"/api/events/{self.event.id}",
            event_payload(code="KEEP-1", name="New name", ticket_price="650.00"),
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.event.refresh_from_db()
        self.assertEqual(self.event.name, "New name")
        self.assertEqual(self.event.ticket_price, Decimal("650.00"))

    def test_update_may_keep_the_events_own_code(self):
        self.as_admin()
        response = self.client.patch(f"/api/events/{self.event.id}", {"code": "keep-1"})
        self.assertEqual(response.status_code, 200, response.data)

    def test_update_to_another_events_code_is_rejected(self):
        other = make_event(code="OTHER-1")
        self.as_admin()
        response = self.client.put(
            f"/api/events/{self.event.id}", event_payload(code=other.code)
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("code", response.data)
        self.event.refresh_from_db()
        self.assertEqual(self.event.code, "KEEP-1")

    def test_regular_user_cannot_update_or_delete(self):
        self.as_user()
        url = f"/api/events/{self.event.id}"
        self.assertEqual(self.client.put(url, event_payload()).status_code, 403)
        self.assertEqual(self.client.patch(url, {"name": "x"}).status_code, 403)
        self.assertEqual(self.client.delete(url).status_code, 403)
        self.assertTrue(Event.objects.filter(pk=self.event.pk).exists())

    def test_admin_can_delete_event(self):
        self.as_admin()
        response = self.client.delete(f"/api/events/{self.event.id}")
        self.assertEqual(response.status_code, 204)
        self.assertFalse(Event.objects.filter(pk=self.event.pk).exists())

    def test_delete_missing_event_is_404(self):
        self.as_admin()
        self.assertEqual(self.client.delete("/api/events/9999").status_code, 404)


class AddSeatsTests(EventApiTestCase):
    def setUp(self):
        super().setUp()
        self.event = make_event(seats_available=10)
        self.url = f"/api/events/{self.event.id}/add-seats"

    def test_admin_can_add_seats(self):
        self.as_admin()
        response = self.client.post(self.url, {"seats": 50})
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["seats_available"], 60)
        self.event.refresh_from_db()
        self.assertEqual(self.event.seats_available, 60)

    def test_regular_user_cannot_add_seats(self):
        self.as_user()
        self.assertEqual(self.client.post(self.url, {"seats": 5}).status_code, 403)
        self.event.refresh_from_db()
        self.assertEqual(self.event.seats_available, 10)

    def test_invalid_seat_counts_are_rejected(self):
        self.as_admin()
        for value in (0, -5, 2.5, "many", None):
            with self.subTest(value=value):
                response = self.client.post(self.url, {"seats": value})
                self.assertEqual(response.status_code, 400)
        self.event.refresh_from_db()
        self.assertEqual(self.event.seats_available, 10)

    def test_unknown_event_is_404(self):
        self.as_admin()
        self.assertEqual(self.client.post("/api/events/9999/add-seats", {"seats": 5}).status_code, 404)
