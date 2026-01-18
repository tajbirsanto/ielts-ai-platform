from fastapi import APIRouter, HTTPException, BackgroundTasks, Depends
from pydantic import BaseModel
from typing import Optional, List
from app.services.grader import grader
from app.services.database import db
from app.routes.auth import get_current_user
import uuid
import random

router = APIRouter(prefix="/writing", tags=["Writing"])


class SubmitWritingRequest(BaseModel):
    task_type: str  # "task1" or "task2"
    prompt: str
    response: str


class WritingGradeResponse(BaseModel):
    submission_id: str
    task_type: str
    overall_score: float
    task_achievement: Optional[float] = None
    task_response: Optional[float] = None
    coherence_cohesion: float
    lexical_resource: float
    grammatical_accuracy: float
    feedback: str
    strengths: List[str]
    improvements: List[str]
    sample_corrections: List[str]


class WritingPromptResponse(BaseModel):
    prompt: str
    task_type: str
    word_limit: str
    time_limit: str


# Sample prompts
TASK1_PROMPTS = [
    {
        "prompt": "The chart below shows the percentage of households in owned and rented accommodation in England and Wales between 1918 and 2011.\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.",
        "word_limit": "150+ words",
        "time_limit": "20 minutes"
    },
    {
        "prompt": "The diagrams below show the life cycle of a species of large fish called the salmon.\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.",
        "word_limit": "150+ words",
        "time_limit": "20 minutes"
    },
    {
        "prompt": "The pie charts below show the comparison of different kinds of energy production of France in two years.\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.",
        "word_limit": "150+ words",
        "time_limit": "20 minutes"
    },
    {
        "prompt": "The graph below shows the consumption of fish and different kinds of meat in a European country between 1979 and 2004.\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.",
        "word_limit": "150+ words",
        "time_limit": "20 minutes"
    },
    {
        "prompt": "The maps below show the centre of a small town called Islip as it is now, and plans for its development.\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.",
        "word_limit": "150+ words",
        "time_limit": "20 minutes"
    }
]

TASK2_PROMPTS = [
    {
        "prompt": "Some people believe that universities should focus on providing academic skills, while others think that universities should prepare students for their future careers.\n\nDiscuss both views and give your own opinion.",
        "word_limit": "250+ words",
        "time_limit": "40 minutes"
    },
    {
        "prompt": "In many countries, the proportion of older people is steadily increasing. Does this trend have more positive or negative effects on society?",
        "word_limit": "250+ words",
        "time_limit": "40 minutes"
    },
    {
        "prompt": "Some people think that the government should provide free housing for people who cannot afford to pay for their own home.\n\nTo what extent do you agree or disagree?",
        "word_limit": "250+ words",
        "time_limit": "40 minutes"
    },
    {
        "prompt": "Many people believe that social networking sites have had a huge negative impact on both individuals and society.\n\nTo what extent do you agree?",
        "word_limit": "250+ words",
        "time_limit": "40 minutes"
    },
    {
        "prompt": "Some people think that all teenagers should be required to do unpaid work in their free time to help the local community. They believe this would benefit both the individual teenager and society as a whole.\n\nDo you agree or disagree?",
        "word_limit": "250+ words",
        "time_limit": "40 minutes"
    }
]


@router.get("/prompts/{task_type}", response_model=WritingPromptResponse)
async def get_writing_prompt(task_type: str):
    """Get a random writing prompt for the specified task type"""
    if task_type not in ["task1", "task2"]:
        raise HTTPException(status_code=400, detail="Invalid task type. Use 'task1' or 'task2'")
    
    prompts = TASK1_PROMPTS if task_type == "task1" else TASK2_PROMPTS
    selected = random.choice(prompts)
    
    return WritingPromptResponse(
        prompt=selected["prompt"],
        task_type=task_type,
        word_limit=selected["word_limit"],
        time_limit=selected["time_limit"]
    )


@router.post("/submit", response_model=WritingGradeResponse)
async def submit_writing(
    request: SubmitWritingRequest,
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(get_current_user)
):
    """Submit writing for grading"""
    if request.task_type not in ["task1", "task2"]:
        raise HTTPException(status_code=400, detail="Invalid task type")
    
    # Validate response length
    word_count = len(request.response.split())
    min_words = 150 if request.task_type == "task1" else 250
    
    if word_count < min_words * 0.5:  # Allow some flexibility
        raise HTTPException(
            status_code=400, 
            detail=f"Response too short. Minimum {min_words} words expected, got {word_count}."
        )
    
    try:
        # Grade the submission
        grade_result = await grader.grade_writing(
            task_type=request.task_type,
            prompt=request.prompt,
            response=request.response
        )
        
        # Create submission record
        submission_id = str(uuid.uuid4())
        submission_data = {
            "id": submission_id,
            "user_id": current_user["id"],
            "task_type": request.task_type,
            "prompt": request.prompt,
            "response": request.response,
            "word_count": word_count,
            "overall_score": grade_result.get("overall_score", 0),
            "task_achievement": grade_result.get("task_achievement") or grade_result.get("task_response"),
            "coherence_cohesion": grade_result.get("coherence_cohesion", 0),
            "lexical_resource": grade_result.get("lexical_resource", 0),
            "grammatical_accuracy": grade_result.get("grammatical_accuracy", 0),
            "feedback": grade_result.get("feedback", ""),
            "strengths": grade_result.get("strengths", []),
            "improvements": grade_result.get("improvements", []),
            "sample_corrections": grade_result.get("sample_corrections", [])
        }
        
        # Save to database in background
        background_tasks.add_task(db.create_writing_submission, submission_data)
        
        return WritingGradeResponse(
            submission_id=submission_id,
            task_type=request.task_type,
            overall_score=grade_result.get("overall_score", 0),
            task_achievement=grade_result.get("task_achievement") if request.task_type == "task1" else None,
            task_response=grade_result.get("task_response") if request.task_type == "task2" else None,
            coherence_cohesion=grade_result.get("coherence_cohesion", 0),
            lexical_resource=grade_result.get("lexical_resource", 0),
            grammatical_accuracy=grade_result.get("grammatical_accuracy", 0),
            feedback=grade_result.get("feedback", ""),
            strengths=grade_result.get("strengths", []),
            improvements=grade_result.get("improvements", []),
            sample_corrections=grade_result.get("sample_corrections", [])
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Grading failed: {str(e)}")


@router.get("/history")
async def get_writing_history(
    limit: int = 10,
    current_user: dict = Depends(get_current_user)
):
    """Get user's writing submission history"""
    submissions = await db.get_user_writing_submissions(current_user["id"], limit)
    return {"submissions": submissions}


@router.get("/submission/{submission_id}")
async def get_writing_submission(
    submission_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a specific writing submission"""
    submission = await db.get_writing_submission(submission_id)
    
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    
    if submission["user_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    return submission
