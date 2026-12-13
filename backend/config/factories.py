import itertools
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.utils import timezone

from events.models import Category, Event

PASSWORD = "S3cure-Pass!42"
_counter = itertools.count(1)


def make_user(username="alice", *, staff=False, password=PASSWORD):   
    user = get_user_model().objects.create_user(
        username=username, email=f"{username}@example.com", password=password
    )
    if staff:
        user.is_staff = True
        user.save(update_fields=["is_staff"])
    return user


def make_event(**overrides):
    n = next(_counter)
    data = {
        "code": f"EVT-{n:04d}",
        "name": f"Event {n}",
        "venue": "Main Hall",
        "category": Category.CONCERT,
        "description": "",
        "starts_at": timezone.now() + timedelta(days=7),
        "ticket_price": Decimal("500.00"),
        "seats_available": 100,
    }
    data.update(overrides)
    return Event.objects.create(**data)
