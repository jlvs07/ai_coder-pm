from __future__ import annotations

import sqlite3

from app.database import initialize_database
from app.security import verify_password


def test_legacy_users_table_is_migrated_with_password_hash(tmp_path, monkeypatch):
    database_file = tmp_path / "legacy.db"
    monkeypatch.setenv("DATABASE_PATH", str(database_file))
    connection = sqlite3.connect(database_file)
    connection.executescript(
        """
        CREATE TABLE users (
            id TEXT PRIMARY KEY NOT NULL,
            username TEXT UNIQUE NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        INSERT INTO users (id, username) VALUES ('user-demo', 'usuario');
        """
    )
    connection.close()

    initialize_database()

    connection = sqlite3.connect(database_file)
    password_hash = connection.execute(
        "SELECT password_hash FROM users WHERE username = 'usuario'"
    ).fetchone()[0]
    connection.close()

    assert verify_password("contraseña", password_hash)


def test_register_creates_user_board_and_allows_login(client):
    response = client.post(
        "/api/auth/register",
        json={"username": "  nueva  ", "password": "secreto123"},
    )
    assert response.status_code == 201
    assert response.json() == {"username": "nueva"}

    login = client.post(
        "/api/auth/login",
        json={"username": "nueva", "password": "secreto123"},
    )
    assert login.status_code == 200
    assert login.json() == {"username": "nueva"}

    board = client.get("/api/boards/nueva")
    assert board.status_code == 200
    columns = board.json()["columns"]
    assert [column["title"] for column in columns] == [
        "Backlog",
        "Discovery",
        "In Progress",
        "Review",
        "Done",
    ]
    assert board.json()["cards"] == {}


def test_register_rejects_duplicate_usernames(client):
    payload = {"username": "repetido", "password": "secreto123"}
    assert client.post("/api/auth/register", json=payload).status_code == 201

    duplicate = client.post("/api/auth/register", json=payload)

    assert duplicate.status_code == 409
    assert duplicate.json()["detail"] == "El nombre de usuario ya está en uso."


def test_login_rejects_invalid_credentials(client):
    response = client.post(
        "/api/auth/login",
        json={"username": "usuario", "password": "incorrecta"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Usuario o contraseña incorrectos."


def test_change_password_updates_credentials(client):
    invalid_current = client.post(
        "/api/auth/change-password",
        json={
            "username": "usuario",
            "currentPassword": "incorrecta",
            "newPassword": "nueva-clave",
        },
    )
    assert invalid_current.status_code == 401
    assert (
        invalid_current.json()["detail"]
        == "La contraseña actual no es correcta."
    )

    changed = client.post(
        "/api/auth/change-password",
        json={
            "username": "usuario",
            "currentPassword": "contraseña",
            "newPassword": "nueva-clave",
        },
    )
    assert changed.status_code == 200
    assert changed.json() == {"status": "ok"}

    old_login = client.post(
        "/api/auth/login",
        json={"username": "usuario", "password": "contraseña"},
    )
    assert old_login.status_code == 401

    new_login = client.post(
        "/api/auth/login",
        json={"username": "usuario", "password": "nueva-clave"},
    )
    assert new_login.status_code == 200


def test_auth_payload_validation(client):
    assert (
        client.post(
            "/api/auth/register",
            json={"username": "  ", "password": "secreto123"},
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/auth/register",
            json={"username": "corto", "password": "123"},
        ).status_code
        == 422
    )
