from django.urls import re_path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import LoginView, MeView, RegisterView

# Patterns accept an optional trailing slash so ``/api/auth/login`` and
# ``/api/auth/login/`` both work (POSTs cannot be redirected by APPEND_SLASH).
urlpatterns = [
    re_path(r"^register/?$", RegisterView.as_view(), name="auth-register"),
    re_path(r"^login/?$", LoginView.as_view(), name="auth-login"),
    re_path(r"^me/?$", MeView.as_view(), name="auth-me"),
    re_path(r"^token/refresh/?$", TokenRefreshView.as_view(), name="auth-refresh"),
]
