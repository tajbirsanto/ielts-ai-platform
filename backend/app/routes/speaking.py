from fastapi import APIRouter, HTTPException, UploadFile, File, Form, BackgroundTasks, Depends
from pydantic import BaseModel
from typing import Optional, List
from app.services.grader import grader
from app.services.database import db
from app.routes.auth import get_current_user
import uuid
import random
import tempfile
import os

router = APIRouter(prefix="/speaking", tags=["Speaking"])


class SpeakingSubmitRequest(BaseModel):
    part: int  # 1, 2, or 3
    question: str
    transcript: str


class SpeakingGradeResponse(BaseModel):
    submission_id: str
    part: int
    overall_score: float
    fluency_coherence: float
    lexical_resource: float
    grammatical_accuracy: float
    pronunciation: float
    feedback: str
    strengths: List[str]
    improvements: List[str]
    model_answer: str


class SpeakingQuestionResponse(BaseModel):
    part: int
    questions: List[str]
    instructions: str
    time_limit: str


# Speaking questions by part
PART1_QUESTIONS = [
    # Topic: Hometown
    ["Where is your hometown?", "What do you like most about your hometown?", "How has your hometown changed in recent years?", "Do you think you will continue to live in your hometown?"],
    # Topic: Work/Study
    ["Do you work or are you a student?", "What do you like about your job/studies?", "What would you like to change about your job/studies?", "What are your future career plans?"],
    # Topic: Hobbies
    ["What do you like to do in your free time?", "How did you become interested in this hobby?", "Do you think hobbies are important? Why?", "Would you like to try any new hobbies?"],
    # Topic: Technology
    ["How often do you use technology?", "What technology do you find most useful?", "Do you think we rely too much on technology?", "What new technology would you like to see developed?"],
    # Topic: Reading
    ["Do you like reading?", "What kind of books do you prefer?", "Do you think reading is important?", "How has the way people read changed in recent years?"]
]

PART2_QUESTIONS = [
    {
        "topic": "Describe a book that you have read recently",
        "points": ["what the book was about", "why you decided to read it", "what you learned from it", "and explain whether you would recommend it to others"]
    },
    {
        "topic": "Describe a place you have visited that you found interesting",
        "points": ["where it was", "when you visited", "what you did there", "and explain why you found it interesting"]
    },
    {
        "topic": "Describe a person who has influenced you",
        "points": ["who this person is", "how you know them", "what they have done", "and explain how they have influenced you"]
    },
    {
        "topic": "Describe a skill you would like to learn",
        "points": ["what the skill is", "why you want to learn it", "how you would learn it", "and explain how this skill would benefit you"]
    },
    {
        "topic": "Describe a memorable event in your life",
        "points": ["what the event was", "when it happened", "who was involved", "and explain why it was memorable"]
    }
]

PART3_QUESTIONS = [
    # Follow-up to Books topic
    ["What are the benefits of reading books compared to watching films?", "How do you think technology has changed the way people read?", "Do you think libraries will become less important in the future?", "Should governments do more to encourage reading?"],
    # Follow-up to Places topic
    ["Why do people like to travel?", "How has tourism affected local communities?", "What can be done to make tourism more sustainable?", "Do you think virtual travel experiences will replace actual travel?"],
    # Follow-up to People/Influence
    ["What qualities make a good role model?", "Do celebrities have a responsibility to be good role models?", "How have role models changed compared to previous generations?", "Is it better to have role models from your own country or from abroad?"],
    # Follow-up to Skills
    ["What skills are most important in today's workplace?", "How has technology changed the skills people need?", "Should schools focus more on practical skills?", "Will artificial intelligence make some skills obsolete?"],
    # Follow-up to Memorable events
    ["Why are memories important to people?", "How do people usually record important events?", "Do you think social media has changed how we remember events?", "Are positive or negative memories more likely to be remembered?"]
]


@router.get("/questions/{part}", response_model=SpeakingQuestionResponse)
async def get_speaking_questions(part: int):
    """Get speaking questions for the specified part"""
    if part not in [1, 2, 3]:
        raise HTTPException(status_code=400, detail="Invalid part. Use 1, 2, or 3")
    
    if part == 1:
        questions_set = random.choice(PART1_QUESTIONS)
        return SpeakingQuestionResponse(
            part=1,
            questions=questions_set,
            instructions="Answer each question with 2-3 sentences. The examiner will ask follow-up questions.",
            time_limit="4-5 minutes total"
        )
    
    elif part == 2:
        question = random.choice(PART2_QUESTIONS)
        full_question = f"{question['topic']}.\n\nYou should say:\n" + "\n".join([f"• {point}" for point in question["points"]])
        return SpeakingQuestionResponse(
            part=2,
            questions=[full_question],
            instructions="You have 1 minute to prepare, then speak for 1-2 minutes on the topic.",
            time_limit="1 min preparation + 2 min speaking"
        )
    
    else:  # part 3
        questions = random.choice(PART3_QUESTIONS)
        return SpeakingQuestionResponse(
            part=3,
            questions=questions,
            instructions="Discuss these questions in depth. Give detailed explanations and examples.",
            time_limit="4-5 minutes total"
        )


@router.post("/submit", response_model=SpeakingGradeResponse)
async def submit_speaking(
    request: SpeakingSubmitRequest,
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(get_current_user)
):
    """Submit speaking transcript for grading"""
    if request.part not in [1, 2, 3]:
        raise HTTPException(status_code=400, detail="Invalid part number")
    
    if len(request.transcript.split()) < 20:
        raise HTTPException(status_code=400, detail="Transcript too short")
    
    try:
        # Grade the submission
        grade_result = await grader.grade_speaking(
            part=request.part,
            question=request.question,
            transcript=request.transcript
        )
        
        # Create submission record
        submission_id = str(uuid.uuid4())
        submission_data = {
            "id": submission_id,
            "user_id": current_user["id"],
            "part": request.part,
            "question": request.question,
            "transcript": request.transcript,
            "overall_score": grade_result.get("overall_score", 0),
            "fluency_coherence": grade_result.get("fluency_coherence", 0),
            "lexical_resource": grade_result.get("lexical_resource", 0),
            "grammatical_accuracy": grade_result.get("grammatical_accuracy", 0),
            "pronunciation": grade_result.get("pronunciation", 0),
            "feedback": grade_result.get("feedback", ""),
            "strengths": grade_result.get("strengths", []),
            "improvements": grade_result.get("improvements", []),
            "model_answer": grade_result.get("model_answer", "")
        }
        
        # Save to database in background
        background_tasks.add_task(db.create_speaking_submission, submission_data)
        
        return SpeakingGradeResponse(
            submission_id=submission_id,
            part=request.part,
            overall_score=grade_result.get("overall_score", 0),
            fluency_coherence=grade_result.get("fluency_coherence", 0),
            lexical_resource=grade_result.get("lexical_resource", 0),
            grammatical_accuracy=grade_result.get("grammatical_accuracy", 0),
            pronunciation=grade_result.get("pronunciation", 0),
            feedback=grade_result.get("feedback", ""),
            strengths=grade_result.get("strengths", []),
            improvements=grade_result.get("improvements", []),
            model_answer=grade_result.get("model_answer", "")
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Grading failed: {str(e)}")


@router.post("/transcribe")
async def transcribe_audio(
    audio: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    """Transcribe audio file to text"""
    # Validate file type
    allowed_types = ["audio/wav", "audio/mp3", "audio/mpeg", "audio/webm", "audio/ogg"]
    if audio.content_type not in allowed_types:
        raise HTTPException(
            status_code=400, 
            detail=f"Invalid audio format. Allowed: {', '.join(allowed_types)}"
        )
    
    try:
        # Save to temp file
        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as tmp:
            content = await audio.read()
            tmp.write(content)
            tmp_path = tmp.name
        
        # Transcribe
        transcript = await grader.transcribe_audio(tmp_path)
        
        # Clean up
        os.unlink(tmp_path)
        
        return {"transcript": transcript}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")


@router.get("/history")
async def get_speaking_history(
    limit: int = 10,
    current_user: dict = Depends(get_current_user)
):
    """Get user's speaking submission history"""
    submissions = await db.get_user_speaking_submissions(current_user["id"], limit)
    return {"submissions": submissions}


@router.get("/submission/{submission_id}")
async def get_speaking_submission(
    submission_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a specific speaking submission"""
    submission = await db.get_speaking_submission(submission_id)
    
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    
    if submission["user_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    return submission
