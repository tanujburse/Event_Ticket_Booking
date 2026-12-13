"""Role-based permissions.

Roles are derived from Django's built-in ``is_staff`` flag: staff users are
administrators, everyone else is a regular user. Administrators are created
with ``manage.py createsuperuser`` (or the ``seed_demo`` command) so nobody can
promote themselves through the public registration endpoint.
"""
from rest_framework.permissions import BasePermission


class IsAdmin(BasePermission):
    """Allow access only to authenticated administrators."""

    message = "Only administrators can perform this action."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_staff)
