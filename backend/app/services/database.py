from supabase import create_client, Client
from app.config import settings
from typing import Optional, Dict, Any, List
import uuid
from datetime import datetime


class Database:
    def __init__(self):
        self.client: Client = create_client(
            settings.supabase_url,
            settings.supabase_key
        )
    
    # User methods
    async def get_user_by_id(self, user_id: str) -> Optional[Dict[str, Any]]:
        """Get user by ID"""
        result = self.client.table("users").select("*").eq("id", user_id).execute()
        return result.data[0] if result.data else None
    
    async def get_user_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        """Get user by email"""
        result = self.client.table("users").select("*").eq("email", email).execute()
        return result.data[0] if result.data else None
    
    async def create_user(self, user_data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a new user"""
        user_data["id"] = str(uuid.uuid4())
        user_data["created_at"] = datetime.utcnow().isoformat()
        result = self.client.table("users").insert(user_data).execute()
        return result.data[0] if result.data else None
    
    async def update_user(self, user_id: str, user_data: Dict[str, Any]) -> Dict[str, Any]:
        """Update user data"""
        user_data["updated_at"] = datetime.utcnow().isoformat()
        result = self.client.table("users").update(user_data).eq("id", user_id).execute()
        return result.data[0] if result.data else None
    
    # Writing submission methods
    async def create_writing_submission(self, submission_data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a new writing submission"""
        submission_data["id"] = str(uuid.uuid4())
        submission_data["created_at"] = datetime.utcnow().isoformat()
        result = self.client.table("writing_submissions").insert(submission_data).execute()
        return result.data[0] if result.data else None
    
    async def get_writing_submission(self, submission_id: str) -> Optional[Dict[str, Any]]:
        """Get writing submission by ID"""
        result = self.client.table("writing_submissions").select("*").eq("id", submission_id).execute()
        return result.data[0] if result.data else None
    
    async def update_writing_submission(self, submission_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """Update writing submission with grades"""
        data["updated_at"] = datetime.utcnow().isoformat()
        result = self.client.table("writing_submissions").update(data).eq("id", submission_id).execute()
        return result.data[0] if result.data else None
    
    async def get_user_writing_submissions(self, user_id: str, limit: int = 10) -> List[Dict[str, Any]]:
        """Get user's writing submissions"""
        result = self.client.table("writing_submissions")\
            .select("*")\
            .eq("user_id", user_id)\
            .order("created_at", desc=True)\
            .limit(limit)\
            .execute()
        return result.data
    
    # Speaking submission methods
    async def create_speaking_submission(self, submission_data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a new speaking submission"""
        submission_data["id"] = str(uuid.uuid4())
        submission_data["created_at"] = datetime.utcnow().isoformat()
        result = self.client.table("speaking_submissions").insert(submission_data).execute()
        return result.data[0] if result.data else None
    
    async def get_speaking_submission(self, submission_id: str) -> Optional[Dict[str, Any]]:
        """Get speaking submission by ID"""
        result = self.client.table("speaking_submissions").select("*").eq("id", submission_id).execute()
        return result.data[0] if result.data else None
    
    async def update_speaking_submission(self, submission_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """Update speaking submission with grades"""
        data["updated_at"] = datetime.utcnow().isoformat()
        result = self.client.table("speaking_submissions").update(data).eq("id", submission_id).execute()
        return result.data[0] if result.data else None
    
    async def get_user_speaking_submissions(self, user_id: str, limit: int = 10) -> List[Dict[str, Any]]:
        """Get user's speaking submissions"""
        result = self.client.table("speaking_submissions")\
            .select("*")\
            .eq("user_id", user_id)\
            .order("created_at", desc=True)\
            .limit(limit)\
            .execute()
        return result.data
    
    # Test session methods
    async def create_test_session(self, session_data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a new test session"""
        session_data["id"] = str(uuid.uuid4())
        session_data["created_at"] = datetime.utcnow().isoformat()
        result = self.client.table("test_sessions").insert(session_data).execute()
        return result.data[0] if result.data else None
    
    async def get_user_stats(self, user_id: str) -> Dict[str, Any]:
        """Get user statistics"""
        writing = self.client.table("writing_submissions")\
            .select("overall_score")\
            .eq("user_id", user_id)\
            .not_.is_("overall_score", "null")\
            .execute()
        
        speaking = self.client.table("speaking_submissions")\
            .select("overall_score")\
            .eq("user_id", user_id)\
            .not_.is_("overall_score", "null")\
            .execute()
        
        writing_scores = [s["overall_score"] for s in writing.data] if writing.data else []
        speaking_scores = [s["overall_score"] for s in speaking.data] if speaking.data else []
        
        return {
            "writing_count": len(writing_scores),
            "speaking_count": len(speaking_scores),
            "writing_avg": sum(writing_scores) / len(writing_scores) if writing_scores else 0,
            "speaking_avg": sum(speaking_scores) / len(speaking_scores) if speaking_scores else 0,
            "total_tests": len(writing_scores) + len(speaking_scores)
        }


# Singleton instance
db = Database()
