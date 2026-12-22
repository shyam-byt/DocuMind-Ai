import re

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field, ConfigDict

from app.database import get_db
from app.models import User
from app.core.security import encrypt_data, decrypt_data, get_current_user


router = APIRouter(prefix="/profile", tags=["User Profile"])


class ProfileUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str = Field(min_length=2, max_length=150)
    phone: str | None = Field(default=None, max_length=20)
    date_of_birth: str | None = Field(default=None, max_length=10)
    gender: str | None = Field(default=None, max_length=30)

    house: str | None = Field(default=None, max_length=150)
    street: str | None = Field(default=None, max_length=255)
    city: str | None = Field(default=None, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    pin_code: str | None = Field(default=None, max_length=6)
    country: str | None = Field(default=None, max_length=100)

    aadhaar: str | None = Field(default=None, min_length=12, max_length=12)
    pan: str | None = Field(default=None, min_length=10, max_length=10)


def mask_aadhaar(value):
    if not value:
        return None

    return "XXXX-XXXX-" + value[-4:]


def mask_pan(value):
    if not value:
        return None

    return value[:2] + "XXXXXX" + value[-2:]


@router.get("/")
def get_profile(
    current_user: User = Depends(get_current_user),
):
    aadhaar = (
        decrypt_data(current_user.aadhaar_encrypted)
        if current_user.aadhaar_encrypted else None
    )

    pan = (
        decrypt_data(current_user.pan_encrypted)
        if current_user.pan_encrypted else None
    )

    return {
        "full_name": current_user.full_name,
        "email": current_user.email,
        "phone": current_user.phone,
        "date_of_birth": current_user.date_of_birth,
        "gender": current_user.gender,
        "house": current_user.house,
        "street": current_user.street,
        "city": current_user.city,
        "state": current_user.state,
        "pin_code": current_user.pin_code,
        "country": current_user.country,
        "aadhaar": mask_aadhaar(aadhaar),
        "pan": mask_pan(pan),
    }


@router.put("/")
def update_profile(
    data: ProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    full_name = data.full_name.strip()

    if len(full_name) < 2:
        raise HTTPException(
            status_code=400,
            detail="Full name must contain at least 2 characters."
        )

    if data.phone and not re.fullmatch(r"\+?[0-9]{10,15}", data.phone.strip()):
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid mobile number."
        )

    if data.pin_code and not re.fullmatch(r"[0-9]{6}", data.pin_code):
        raise HTTPException(
            status_code=400,
            detail="PIN Code must contain exactly 6 digits."
        )

    if data.date_of_birth:
        if not re.fullmatch(r"\d{2}/\d{2}/\d{4}", data.date_of_birth):
            raise HTTPException(
                status_code=400,
                detail="Date must be in DD/MM/YYYY format."
            )

        from datetime import datetime

        try:
            datetime.strptime(data.date_of_birth, "%d/%m/%Y")
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail="Please enter a valid date."
            )

    if data.aadhaar is not None and not data.aadhaar.isdigit():
        raise HTTPException(
            status_code=400,
            detail="Aadhaar must contain only digits."
        )

    if data.pan is not None and not re.fullmatch(
        r"[A-Z]{5}[0-9]{4}[A-Z]",
        data.pan.upper()
    ):
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid PAN format."
        )

    current_user.full_name = full_name
    current_user.phone = data.phone.strip() if data.phone else None
    current_user.date_of_birth = data.date_of_birth
    current_user.gender = data.gender

    current_user.house = data.house
    current_user.street = data.street
    current_user.city = data.city
    current_user.state = data.state
    current_user.pin_code = data.pin_code
    current_user.country = data.country

    if data.aadhaar is not None:
        current_user.aadhaar_encrypted = encrypt_data(data.aadhaar)

    if data.pan is not None:
        current_user.pan_encrypted = encrypt_data(data.pan.upper())

    try:
        db.commit()
        db.refresh(current_user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update profile."
        )

    return {
        "message": "Profile updated successfully.",
        "full_name": current_user.full_name,
        "email": current_user.email,
    }