import os
from pydantic_settings import BaseSettings
from pydantic import Field

class Settings(BaseSettings):
    PROJECT_NAME: str = "Quantum Autonomous Green Logistics System"
    API_V1_STR: str = "/api/v1"
    
    # JWT Authentication settings
    SECRET_KEY: str = Field(default="QAGLS_SECRET_KEY_FOR_LOCAL_DEV_JWT_MUST_BE_CHANGED_IN_PRODUCTION_12345", env="SECRET_KEY")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 1 day
    
    # MongoDB config
    MONGODB_URL: str = Field(default="mongodb+srv://surendraniranjoan_db_user:<db_password>@qagls.4jchlgy.mongodb.net/?appName=QAGLS", env="MONGODB_URL")
    DATABASE_NAME: str = Field(default="qagls_db", env="DATABASE_NAME")
    
    # Redis config for Celery and caching
    REDIS_URL: str = Field(default="redis://localhost:6379/0", env="REDIS_URL")
    
    # Simulation settings
    SIMULATION_TICK_RATE_SECONDS: float = 3.0
    
    class Config:
        case_sensitive = True
        env_file = ".env"

settings = Settings()
