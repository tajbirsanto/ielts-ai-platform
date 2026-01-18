from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # Supabase
    supabase_url: str
    supabase_key: str
    supabase_anon_key: str
    
    # Groq
    groq_api_key: str
    
    # Cloudflare R2
    r2_account_id: str
    r2_access_key: str
    r2_secret_key: str
    r2_bucket_name: str
    r2_endpoint: str
    
    # Upstash Redis
    redis_url: str
    redis_token: str
    
    # App
    secret_key: str
    environment: str = "development"
    
    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache()
def get_settings():
    return Settings()


settings = get_settings()
