"""Query-string filtering shared by the list and search endpoints.

Supported parameters (all optional, combined with AND):

* ``q``          - text matched against name, venue and event code
* ``name``       - name contains
* ``venue``      - venue contains
* ``category``   - exact category (concert, conference, sports, theatre)
* ``date_from``  - events starting on/after this ``YYYY-MM-DD`` date or ISO datetime
* ``date_to``    - events starting on/before this ``YYYY-MM-DD`` date or ISO datetime
* ``min_price`` / ``max_price`` - inclusive ticket price bounds
"""
import re
from datetime import datetime, time, timedelta
from decimal import Decimal, InvalidOperation

from django.db.models import Q
from django.utils import timezone
from django.utils.dateparse import parse_date, parse_datetime
from rest_framework.exceptions import ValidationError

from .models import Category

_PLAIN_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def _parse_bound(value, field, *, is_end):
    """Turn a date or datetime string into ``(aware_datetime, lookup)``.

    A plain date covers the whole day: a start bound snaps to 00:00 and an end
    bound snaps to 00:00 of the following day (exclusive). A full datetime is
    used as an inclusive bound exactly as given.
    """
    value = value.strip()
    error = ValidationError({field: "Enter a valid date (YYYY-MM-DD) or ISO datetime."})
    try:
        if _PLAIN_DATE.match(value):
            day = parse_date(value)
            if day is None:
                raise error
            start = timezone.make_aware(datetime.combine(day, time.min))
            return (start + timedelta(days=1), "lt") if is_end else (start, "gte")
        moment = parse_datetime(value)
    except ValueError:
        raise error
    if moment is None:
        raise error
    if timezone.is_naive(moment):
        moment = timezone.make_aware(moment)
    return moment, ("lte" if is_end else "gte")


def _parse_price(value, field):
    try:
        price = Decimal(value.strip())
    except InvalidOperation:
        raise ValidationError({field: "Enter a valid price."})
    if not price.is_finite() or price < 0:
        raise ValidationError({field: "Enter a valid price."})
    return price


def filter_events(queryset, params, *, include_past=False):
    """Apply upcoming-only scoping plus the search parameters to ``queryset``."""
    if not include_past:
        queryset = queryset.filter(starts_at__gt=timezone.now())

    q = (params.get("q") or "").strip()
    if q:
        queryset = queryset.filter(
            Q(name__icontains=q) | Q(venue__icontains=q) | Q(code__icontains=q)
        )

    name = (params.get("name") or "").strip()
    if name:
        queryset = queryset.filter(name__icontains=name)

    venue = (params.get("venue") or "").strip()
    if venue:
        queryset = queryset.filter(venue__icontains=venue)

    category = (params.get("category") or "").strip().lower()
    if category:
        if category not in Category.values:
            raise ValidationError(
                {"category": f"Choose one of: {', '.join(Category.values)}."}
            )
        queryset = queryset.filter(category=category)

    date_from = params.get("date_from")
    if date_from:
        moment, lookup = _parse_bound(date_from, "date_from", is_end=False)
        queryset = queryset.filter(**{f"starts_at__{lookup}": moment})

    date_to = params.get("date_to")
    if date_to:
        moment, lookup = _parse_bound(date_to, "date_to", is_end=True)
        queryset = queryset.filter(**{f"starts_at__{lookup}": moment})

    min_price = params.get("min_price")
    if min_price:
        queryset = queryset.filter(ticket_price__gte=_parse_price(min_price, "min_price"))

    max_price = params.get("max_price")
    if max_price:
        queryset = queryset.filter(ticket_price__lte=_parse_price(max_price, "max_price"))

    return queryset
