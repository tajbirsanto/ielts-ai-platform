from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from app.models import UserCreate, UserLogin, Token, User, TokenData
import os

# Configuration
SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


class AuthService:
    def __init__(self):
        # In production, use a real database like Supabase
        self.users_db = {}
    
    def verify_password(self, plain_password: str, hashed_password: str) -> bool:
        return pwd_context.verify(plain_password, hashed_password)
    
    def get_password_hash(self, password: str) -> str:
        return pwd_context.hash(password)
    
    def create_access_token(
        self, 
        data: dict, 
        expires_delta: Optional[timedelta] = None
    ) -> str:
        to_encode = data.copy()
        if expires_delta:
            expire = datetime.utcnow() + expires_delta
        else:
            expire = datetime.utcnow() + timedelta(minutes=15)
        to_encode.update({"exp": expire})
        encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
        return encoded_jwt
    
    async def register(self, user: UserCreate) -> Token:
        if user.email in self.users_db:
            raise Exception("User already exists")
        
        hashed_password = self.get_password_hash(user.password)
        user_id = str(len(self.users_db) + 1)
        
        self.users_db[user.email] = {
            "id": user_id,
            "email": user.email,
            "full_name": user.full_name,
            "hashed_password": hashed_password,
            "created_at": datetime.utcnow()
        }
        
        access_token = self.create_access_token(
            data={"sub": user_id},
            expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        )
        
        return Token(access_token=access_token)
    
    async def login(self, credentials: UserLogin) -> Token:
        user = self.users_db.get(credentials.email)
        
        if not user or not self.verify_password(
            credentials.password, 
            user["hashed_password"]
        ):
            raise Exception("Invalid credentials")
        
        access_token = self.create_access_token(
            data={"sub": user["id"]},
            expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        )
        
        return Token(access_token=access_token)
    
    async def get_current_user(self, token: str) -> User:
        try:
            payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
            user_id: str = payload.get("sub")
            if user_id is None:
                raise Exception("Invalid token")
            token_data = TokenData(user_id=user_id)
        except JWTError:
            raise Exception("Invalid token")
        
        # Find user by ID
        for email, user_data in self.users_db.items():
            if user_data["id"] == token_data.user_id:
                return User(
                    id=user_data["id"],
                    email=email,
                    full_name=user_data["full_name"],
                    created_at=user_data["created_at"]
                )
        
        raise Exception("User not found")
