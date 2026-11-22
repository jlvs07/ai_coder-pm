from __future__ import annotations

import sqlite3
from uuid import uuid4

from app.database import connect_database, create_user_board
from app.security import hash_password, verify_password


class UsernameAlreadyExistsError(Exception):
    pass


class InvalidCredentialsError(Exception):
    pass


def _normalize_username(username: str) -> str:
    return username.strip()


def register_user(username: str, password: str) -> str:
    normalized = _normalize_username(username)
    with connect_database() as connection:
        if connection.execute(
            "SELECT 1 FROM users WHERE username = ?", (normalized,)
        ).fetchone():
            raise UsernameAlreadyExistsError

        user_id = f"user-{uuid4().hex}"
        try:
            connection.execute(
                """
                INSERT INTO users (id, username, password_hash)
                VALUES (?, ?, ?)
                """,
                (user_id, normalized, hash_password(password)),
            )
        except sqlite3.IntegrityError as error:
            raise UsernameAlreadyExistsError from error

        create_user_board(connection, user_id)
    return normalized


def authenticate_user(username: str, password: str) -> str:
    normalized = _normalize_username(username)
    with connect_database() as connection:
        user = connection.execute(
            "SELECT username, password_hash FROM users WHERE username = ?",
            (normalized,),
        ).fetchone()

    if user is None or not verify_password(password, user["password_hash"]):
        raise InvalidCredentialsError
    return user["username"]


def change_password(username: str, current_password: str, new_password: str) -> str:
    normalized = _normalize_username(username)
    with connect_database() as connection:
        user = connection.execute(
            "SELECT id, username, password_hash FROM users WHERE username = ?",
            (normalized,),
        ).fetchone()
        if user is None or not verify_password(
            current_password, user["password_hash"]
        ):
            raise InvalidCredentialsError

        connection.execute(
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (hash_password(new_password), user["id"]),
        )
    return user["username"]
