
import os
import secrets
import smtplib
import jwt

from datetime import datetime, timedelta, timezone
from email.message import EmailMessage

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr, Field

from google.auth.transport.requests import Request
from google.oauth2 import id_token

from app.database import get_db
from app.models import User, PasswordResetOTP
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token
)


router = APIRouter(prefix="/auth", tags=["Authentication"])


# -------------------------
# Request Models
# -------------------------

class SignupRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class GoogleLoginRequest(BaseModel):
    id_token: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class VerifyOTPRequest(BaseModel):
    email: EmailStr
    otp: str = Field(min_length=6, max_length=6)


class ResetPasswordRequest(BaseModel):
    reset_token: str
    new_password: str = Field(min_length=8, max_length=128)


# -------------------------
# Helper Functions
# -------------------------

def get_user_response(user: User):
    token = create_access_token(user.id)

    return {
        "message": "Authentication successful.",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email
        }
    }


def send_otp_email(email: str, otp: str):
    smtp_host = os.getenv("SMTP_HOST")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_email = os.getenv("SMTP_EMAIL")
    smtp_password = os.getenv("SMTP_PASSWORD")

    if not all([smtp_host, smtp_email, smtp_password]):
        raise RuntimeError("SMTP configuration is incomplete.")

    message = EmailMessage()
    message["Subject"] = "DocuMind-AI Password Reset OTP"
    message["From"] = smtp_email
    message["To"] = email

    message.set_content(
        f"""
Hello,

Your DocuMind-AI password reset OTP is:

{otp}

This OTP is valid for 5 minutes.

If you did not request a password reset, please ignore this email.

Do not share this OTP with anyone.
        
DocuMind-AI Team
"""
    )

    with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
        server.starttls()
        server.login(smtp_email, smtp_password)
        server.send_message(message)


def is_otp_expired(otp_record: PasswordResetOTP) -> bool:
    expiry = otp_record.expires_at

    if expiry.tzinfo is None:
        expiry = expiry.replace(tzinfo=timezone.utc)

    return datetime.now(timezone.utc) >= expiry


# -------------------------
# Signup
# -------------------------

@router.post("/signup")
def signup(data: SignupRequest, db: Session = Depends(get_db)):
    email = data.email.lower()

    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered."
        )

    user = User(
        full_name=data.full_name.strip(),
        email=email,
        hashed_password=hash_password(data.password)
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return get_user_response(user)


# -------------------------
# Login
# -------------------------

@router.post("/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    email = data.email.lower()

    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user or not verify_password(
        data.password,
        user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    return get_user_response(user)


# -------------------------
# Google Login
# -------------------------

@router.post("/google")
def google_login(
    data: GoogleLoginRequest,
    db: Session = Depends(get_db)
):
    google_client_id = os.getenv("GOOGLE_CLIENT_ID")

    if not google_client_id:
        raise HTTPException(
            status_code=500,
            detail="Google login is not configured."
        )

    try:
        google_user = id_token.verify_oauth2_token(
            data.id_token,
            Request(),
            google_client_id
        )

    except Exception:
        raise HTTPException(
            status_code=401,
            detail="Invalid Google authentication token."
        )

    email = google_user.get("email", "").lower()
    email_verified = google_user.get("email_verified", False)

    if not email or not email_verified:
        raise HTTPException(
            status_code=401,
            detail="Google email is not verified."
        )

    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user:
        full_name = google_user.get("name") or email.split("@")[0]

        user = User(
            full_name=full_name,
            email=email,
            hashed_password=hash_password(
                secrets.token_urlsafe(32)
            )
        )

        db.add(user)
        db.commit()
        db.refresh(user)

    return get_user_response(user)


# -------------------------
# Forgot Password - Send OTP
# -------------------------

@router.post("/forgot-password")
def forgot_password(
    data: ForgotPasswordRequest,
    db: Session = Depends(get_db)
):
    email = data.email.lower()

    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user:
        return {
            "message": "If this account exists, a reset OTP will be sent."
        }

    # Invalidate previous OTPs
    old_otps = db.query(PasswordResetOTP).filter(
        PasswordResetOTP.user_id == user.id,
        PasswordResetOTP.is_used == False
    ).all()

    for old_otp in old_otps:
        old_otp.is_used = True

    # Generate a new 6-digit OTP
    otp = f"{secrets.randbelow(1000000):06d}"

    otp_record = PasswordResetOTP(
        user_id=user.id,
        otp_hash=hash_password(otp),
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=5),
        attempts=0,
        is_used=False
    )

    db.add(otp_record)
    db.commit()

    try:
        send_otp_email(email, otp)

    except Exception:
        otp_record.is_used = True
        db.commit()

        raise HTTPException(
            status_code=500,
            detail="Unable to send OTP email. Please try again."
        )

    return {
        "message": "If this account exists, a reset OTP will be sent."
    }


# -------------------------
# Verify OTP
# -------------------------

@router.post("/verify-reset-otp")
def verify_reset_otp(
    data: VerifyOTPRequest,
    db: Session = Depends(get_db)
):
    email = data.email.lower()

    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user:
        raise HTTPException(
            status_code=400,
            detail="Invalid or expired OTP."
        )

    otp_record = db.query(PasswordResetOTP).filter(
        PasswordResetOTP.user_id == user.id,
        PasswordResetOTP.is_used == False
    ).order_by(
        PasswordResetOTP.created_at.desc()
    ).first()

    if not otp_record or is_otp_expired(otp_record):
        raise HTTPException(
            status_code=400,
            detail="Invalid or expired OTP."
        )

    if otp_record.attempts >= 5:
        otp_record.is_used = True
        db.commit()

        raise HTTPException(
            status_code=400,
            detail="Too many incorrect attempts. Request a new OTP."
        )

    if not verify_password(data.otp, otp_record.otp_hash):
        otp_record.attempts += 1

        if otp_record.attempts >= 5:
            otp_record.is_used = True

        db.commit()

        raise HTTPException(
            status_code=400,
            detail="Invalid or expired OTP."
        )

    secret_key = os.getenv("JWT_SECRET_KEY")

    if not secret_key:
        raise HTTPException(
            status_code=500,
            detail="JWT secret key is not configured."
        )

    reset_token = jwt.encode(
        {
            "sub": str(user.id),
            "purpose": "password_reset",
            "otp_id": otp_record.id,
            "exp": datetime.now(timezone.utc) + timedelta(minutes=10)
        },
        secret_key,
        algorithm="HS256"
    )

    return {
        "message": "OTP verified successfully.",
        "reset_token": reset_token
    }


# -------------------------
# Reset Password
# -------------------------

@router.post("/reset-password")
def reset_password(
    data: ResetPasswordRequest,
    db: Session = Depends(get_db)
):
    secret_key = os.getenv("JWT_SECRET_KEY")

    if not secret_key:
        raise HTTPException(
            status_code=500,
            detail="JWT secret key is not configured."
        )

    try:
        payload = jwt.decode(
            data.reset_token,
            secret_key,
            algorithms=["HS256"]
        )

        if payload.get("purpose") != "password_reset":
            raise ValueError("Invalid token purpose.")

        user_id = int(payload["sub"])
        otp_id = int(payload["otp_id"])

    except (jwt.InvalidTokenError, ValueError, TypeError, KeyError):
        raise HTTPException(
            status_code=400,
            detail="Invalid or expired reset session."
        )

    user = db.query(User).filter(
        User.id == user_id
    ).first()

    otp_record = db.query(PasswordResetOTP).filter(
        PasswordResetOTP.id == otp_id,
        PasswordResetOTP.user_id == user_id,
        PasswordResetOTP.is_used == False
    ).first()

    if not user or not otp_record or is_otp_expired(otp_record):
        raise HTTPException(
            status_code=400,
            detail="Invalid or expired reset session."
        )

    user.hashed_password = hash_password(data.new_password)
    otp_record.is_used = True

    db.commit()

    return {
        "message": "Password reset successfully."
    }
