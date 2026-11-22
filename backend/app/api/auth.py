from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app import auth
from app.api.schemas import ChangePasswordRequest, LoginRequest, RegisterRequest

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", status_code=201)
def register(payload: RegisterRequest) -> dict:
    try:
        username = auth.register_user(payload.username, payload.password)
    except auth.UsernameAlreadyExistsError as error:
        raise HTTPException(
            status_code=409, detail="El nombre de usuario ya está en uso."
        ) from error
    return {"username": username}


@router.post("/login")
def login(payload: LoginRequest) -> dict:
    try:
        username = auth.authenticate_user(payload.username, payload.password)
    except auth.InvalidCredentialsError as error:
        raise HTTPException(
            status_code=401, detail="Usuario o contraseña incorrectos."
        ) from error
    return {"username": username}


@router.post("/change-password")
def change_password(payload: ChangePasswordRequest) -> dict:
    try:
        auth.change_password(
            payload.username, payload.currentPassword, payload.newPassword
        )
    except auth.InvalidCredentialsError as error:
        raise HTTPException(
            status_code=401, detail="La contraseña actual no es correcta."
        ) from error
    return {"status": "ok"}
