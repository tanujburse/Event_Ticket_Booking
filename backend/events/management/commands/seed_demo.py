"""Create demo accounts and sample events: ``python manage.py seed_demo``."""
from datetime import timedelta, timezone as dt_timezone
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from events.models import Event

User = get_user_model()

# Seed times are written as India Standard Time (UTC+05:30, no DST).
IST = dt_timezone(timedelta(hours=5, minutes=30))

ADMIN = {"username": "admin", "email": "admin@example.com", "password": "Admin@12345"}
DEMO_USER = {"username": "demo", "email": "demo@example.com", "password": "Demo@12345"}

# (code, name, venue, category, days from now, hour, price, seats, description)
EVENTS = [
    ("MUS-001", "Midnight Echoes Live", "Phoenix Arena, Pune", "concert", 6, 19, "1499.00", 250,
     "An indie-rock double bill with a full light show."),
    ("MUS-002", "Jazz on the Terrace", "Blue Door Lounge, Koregaon Park", "concert", 12, 20, "799.00", 60,
     "A relaxed evening of live jazz standards."),
    ("CNF-001", "DevSummit 2027", "Convention Centre, Hinjewadi", "conference", 21, 9, "2500.00", 400,
     "Two days of talks on cloud, AI and developer tooling."),
    ("CNF-002", "Product Leaders Forum", "Westin Pune", "conference", 34, 10, "3999.00", 120,
     "A one-day forum for product managers and founders."),
    ("SPT-001", "City Derby: Pune FC vs Mumbai United", "Balewadi Stadium", "sports", 9, 18, "600.00", 5000,
     "The season's biggest football fixture."),
    ("SPT-002", "Sunrise Half Marathon", "Mula River Trail", "sports", 27, 5, "350.00", 800,
     "A 21 km run along the river, timed chip included."),
    ("THR-001", "The Last Train to Nowhere", "Tilak Smarak Mandir", "theatre", 4, 19, "450.00", 8,
     "A critically acclaimed one-act drama. Seats are limited."),
    ("THR-002", "Midsummer Night's Dream", "Bal Gandharva Rang Mandir", "theatre", 16, 18, "650.00", 200,
     "Shakespeare's comedy, reimagined for a modern stage."),
    ("MUS-099", "Retro Disco Night (past)", "Phoenix Arena, Pune", "concert", -3, 21, "500.00", 40,
     "A past event, visible to administrators only."),
]


class Command(BaseCommand):
    help = "Create demo admin/user accounts and sample events (safe to re-run)."

    def handle(self, *args, **options):
        if not User.objects.filter(username=ADMIN["username"]).exists():
            User.objects.create_superuser(**ADMIN)
            self.stdout.write(self.style.SUCCESS(
                f"Created admin  -> {ADMIN['username']} / {ADMIN['password']}"))
        if not User.objects.filter(username=DEMO_USER["username"]).exists():
            User.objects.create_user(**DEMO_USER)
            self.stdout.write(self.style.SUCCESS(
                f"Created user   -> {DEMO_USER['username']} / {DEMO_USER['password']}"))

        base = timezone.now().astimezone(IST).replace(minute=0, second=0, microsecond=0)
        created = 0
        for code, name, venue, category, days, hour, price, seats, description in EVENTS:
            starts_at = (base + timedelta(days=days)).replace(hour=hour)
            _, was_created = Event.objects.get_or_create(
                code=code,
                defaults={
                    "name": name,
                    "venue": venue,
                    "category": category,
                    "description": description,
                    "starts_at": starts_at,
                    "ticket_price": Decimal(price),
                    "seats_available": seats,
                },
            )
            created += int(was_created)
        self.stdout.write(self.style.SUCCESS(f"Created {created} new event(s)."))
