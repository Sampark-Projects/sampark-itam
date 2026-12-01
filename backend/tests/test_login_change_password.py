"""A user created with a temporary password sets a new one from the login page."""
import asyncio

import pytest
from starlette.requests import Request

from app import main
from app.errors.exceptions import ErrorCodeException
from app.services.auth import get_password_hash, verify_password

from tests.test_api_ot_modules import World, db  # noqa: F401  (db is the fixture)

STRONG = "Correct-Horse-9-Battery"


def _request():
    return Request({"type": "http", "method": "POST", "path": "/login/change-password", "headers": [], "client": ("1.2.3.4", 1)})


@pytest.fixture(autouse=True)
def no_rate_limit(monkeypatch):
    monkeypatch.setattr(main, "check_rate_limit_strict", lambda *a, **k: True)


def make(db, required=True, password="Temp-Pass-1"):
    w = World(db)
    user = w.user({"assets": 2}, "temp")
    user.password_hash = get_password_hash(password)
    user.password_change_required = required
    db.commit()
    return user


def change(db, user, current, new):
    return asyncio.run(main.change_required_password(email=user.email, current_password=current, new_password=new, db=db, request=_request()))


def test_the_new_password_replaces_the_temporary_one_and_clears_the_flag(db):
    user = make(db)
    assert change(db, user, "Temp-Pass-1", STRONG)["detail"]
    db.refresh(user)
    assert user.password_change_required is False and verify_password(STRONG, user.password_hash)
    assert not verify_password("Temp-Pass-1", user.password_hash)


def test_the_wrong_current_password_is_refused_and_counted(db):
    user = make(db)
    with pytest.raises(ErrorCodeException) as err:
        change(db, user, "not-the-password", STRONG)
    assert err.value.status_code == 401
    db.refresh(user)
    assert user.failed_login_attempts == 1 and user.password_change_required is True and verify_password("Temp-Pass-1", user.password_hash)


def test_a_weak_or_unchanged_password_and_a_user_who_needs_no_change_are_refused(db):
    user = make(db)
    with pytest.raises(Exception):
        change(db, user, "Temp-Pass-1", "short")
    with pytest.raises(ErrorCodeException):
        change(db, user, "Temp-Pass-1", "Temp-Pass-1")
    db.refresh(user)
    assert user.password_change_required is True
    normal = make(db, required=False)
    with pytest.raises(ErrorCodeException) as err:
        change(db, normal, "Temp-Pass-1", STRONG)
    assert err.value.status_code == 400
