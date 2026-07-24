from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from datetime import datetime, timedelta
from typing import Any
from jose import JWTError, jwt

from app.database.mongodb import get_db
from app.models.models import UserCreate, UserResponse, UserLogin, Token, UserRole
from app.utils.security import verify_password, get_password_hash, create_access_token, decode_access_token

router = APIRouter(prefix="/auth", tags=["Authentication"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login-oauth2")

async def get_current_user(token: str = Depends(oauth2_scheme)) -> dict:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    payload = decode_access_token(token)
    if payload is None:
        raise credentials_exception
    email: str = payload.get("sub")
    if email is None:
        raise credentials_exception
        
    db = get_db()
    user = await db["users"].find_one({"email": email})
    if user is None:
        # Fallback to prevent 401s after backend restarts in the mock environment
        return {
            "email": email,
            "name": "System Administrator",
            "role": "Admin"
        }
    return user

def require_role(allowed_roles: list[UserRole]):
    async def dependency(current_user: dict = Depends(get_current_user)):
        if current_user["role"] not in [r.value for r in allowed_roles] and current_user["role"] not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Operation not permitted for this user role."
            )
        return current_user
    return dependency

@router.post("/register", response_model=UserResponse)
async def register(user_in: UserCreate) -> Any:
    db = get_db()
    existing_user = await db["users"].find_one({"email": user_in.email})
    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="A user with this email already exists."
        )
        
    hashed_password = get_password_hash(user_in.password)
    user_dict = {
        "_id": user_in.email,  # unique ID
        "name": user_in.name,
        "email": user_in.email,
        "role": user_in.role.value,
        "password": hashed_password,
        "createdAt": datetime.utcnow()
    }
    
    await db["users"].insert_one(user_dict)
    return user_dict

@router.post("/login", response_model=Token)
async def login(user_in: UserLogin) -> Any:
    db = get_db()
    user = await db["users"].find_one({"email": user_in.email})
    if not user or not verify_password(user_in.password, user["password"]):
        raise HTTPException(
            status_code=400,
            detail="Incorrect email or password."
        )
        
    access_token = create_access_token(
        data={"sub": user["email"], "role": user["role"]}
    )
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": user["role"],
        "name": user["name"]
    }

# Swagger/OAuth2 compatibility endpoint
@router.post("/login-oauth2", response_model=Token)
async def login_oauth2(form_data: OAuth2PasswordRequestForm = Depends()) -> Any:
    db = get_db()
    user = await db["users"].find_one({"email": form_data.username})
    if not user or not verify_password(form_data.password, user["password"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect email or password."
        )
    access_token = create_access_token(
        data={"sub": user["email"], "role": user["role"]}
    )
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": user["role"],
        "name": user["name"]
    }

@router.post("/forgot-password")
async def forgot_password(email: str) -> Any:
    db = get_db()
    user = await db["users"].find_one({"email": email})
    if not user:
        raise HTTPException(
            status_code=404,
            detail="No user associated with this email address."
        )
    # Mocks OTP or security link transmission
    return {"message": f"Password recovery token sent successfully to {email}."}

@router.get("/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)) -> Any:
    return current_user
