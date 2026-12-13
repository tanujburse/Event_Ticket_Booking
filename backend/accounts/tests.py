"""Tests for registration, login and role handling."""
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from config.factories import PASSWORD, make_user

User = get_user_model()


class RegisterTests(APITestCase):
    url = "/api/auth/register"

    def payload(self, **overrides):
        data = {"username": "newuser", "email": "new@example.com", "password": PASSWORD}
        data.update(overrides)
        return data

    def test_register_creates_regular_user_and_returns_tokens(self):
        response = self.client.post(self.url, self.payload())
        self.assertEqual(response.status_code, 201)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["role"], "user")
        self.assertNotIn("password", response.data["user"])
        user = User.objects.get(username="newuser")
        self.assertFalse(user.is_staff)
        self.assertTrue(user.check_password(PASSWORD))

    def test_register_cannot_grant_admin_rights(self):
        response = self.client.post(self.url, self.payload(is_staff=True, role="admin"))
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["user"]["role"], "user")
        self.assertFalse(User.objects.get(username="newuser").is_staff)

    def test_duplicate_username_is_rejected_case_insensitively(self):
        make_user("taken")
        response = self.client.post(self.url, self.payload(username="TAKEN"))
        self.assertEqual(response.status_code, 400)
        self.assertIn("username", response.data)

    def test_duplicate_email_is_rejected(self):
        make_user("taken")  # email taken@example.com
        response = self.client.post(self.url, self.payload(email="Taken@Example.com"))
        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data)

    def test_weak_password_is_rejected(self):
        response = self.client.post(self.url, self.payload(password="12345678"))
        self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.data)

    def test_missing_fields_are_rejected(self):
        response = self.client.post(self.url, {})
        self.assertEqual(response.status_code, 400)
        for field in ("username", "email", "password"):
            self.assertIn(field, response.data)


class LoginTests(APITestCase):
    url = "/api/auth/login"

    def setUp(self):
        self.user = make_user("alice")

    def test_login_with_username_returns_tokens_and_user(self):
        response = self.client.post(self.url, {"username": "alice", "password": PASSWORD})
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["username"], "alice")

    def test_login_with_email(self):
        response = self.client.post(
            self.url, {"username": "alice@example.com", "password": PASSWORD}
        )
        self.assertEqual(response.status_code, 200)

    def test_wrong_password_returns_401(self):
        response = self.client.post(self.url, {"username": "alice", "password": "nope"})
        self.assertEqual(response.status_code, 401)
        self.assertIn("detail", response.data)

    def test_missing_credentials_return_400(self):
        response = self.client.post(self.url, {})
        self.assertEqual(response.status_code, 400)

    def test_admin_role_is_reported(self):
        make_user("boss", staff=True)
        response = self.client.post(self.url, {"username": "boss", "password": PASSWORD})
        self.assertEqual(response.data["user"]["role"], "admin")


class TokenAuthTests(APITestCase):
    def test_protected_endpoint_requires_token(self):
        response = self.client.get("/api/auth/me")
        self.assertEqual(response.status_code, 401)

    def test_access_token_from_login_authenticates_requests(self):
        make_user("alice")
        login = self.client.post("/api/auth/login", {"username": "alice", "password": PASSWORD})
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")
        response = self.client.get("/api/auth/me")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["username"], "alice")

    def test_garbage_token_is_rejected(self):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer not-a-real-token")
        self.assertEqual(self.client.get("/api/events").status_code, 401)

    def test_refresh_token_issues_new_access_token(self):
        make_user("alice")
        login = self.client.post("/api/auth/login", {"username": "alice", "password": PASSWORD})
        response = self.client.post("/api/auth/token/refresh", {"refresh": login.data["refresh"]})
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
