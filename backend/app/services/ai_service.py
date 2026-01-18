import os
from groq import Groq
from app.models import (
    WritingSubmission, 
    WritingFeedback, 
    SpeakingSubmission, 
    SpeakingFeedback
)

GROQ_API_KEY = os.getenv("GROQ_API_KEY")


class AIService:
    def __init__(self):
        self.client = Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None
    
    async def evaluate_writing(self, submission: WritingSubmission) -> WritingFeedback:
        """Evaluate IELTS writing using Groq AI"""
        if not self.client:
            # Return mock feedback if no API key
            return WritingFeedback(
                score=6.5,
                task_achievement=6.5,
                coherence_cohesion=6.0,
                lexical_resource=7.0,
                grammatical_accuracy=6.5,
                feedback="This is a mock evaluation. Please set up GROQ_API_KEY for real AI feedback.",
                suggestions=["Add more specific examples", "Improve paragraph transitions"]
            )
        
        prompt = f"""You are an expert IELTS examiner. Evaluate the following IELTS Writing {submission.task_type} response.

Task Prompt: {submission.prompt}

Student Response: {submission.response}

Please evaluate this response according to IELTS Writing band descriptors and provide:
1. Overall band score (0-9, can use .5)
2. Task Achievement score (0-9)
3. Coherence and Cohesion score (0-9)
4. Lexical Resource score (0-9)
5. Grammatical Range and Accuracy score (0-9)
6. Detailed feedback explaining the scores
7. Specific suggestions for improvement

Respond in JSON format:
{{
    "score": <overall_score>,
    "task_achievement": <score>,
    "coherence_cohesion": <score>,
    "lexical_resource": <score>,
    "grammatical_accuracy": <score>,
    "feedback": "<detailed_feedback>",
    "suggestions": ["<suggestion1>", "<suggestion2>", ...]
}}"""

        response = self.client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            response_format={"type": "json_object"}
        )
        
        import json
        result = json.loads(response.choices[0].message.content)
        
        return WritingFeedback(**result)
    
    async def evaluate_speaking(self, submission: SpeakingSubmission) -> SpeakingFeedback:
        """Evaluate IELTS speaking using Groq AI"""
        if not self.client:
            # Return mock feedback if no API key
            return SpeakingFeedback(
                score=6.5,
                fluency_coherence=6.5,
                lexical_resource=6.5,
                grammatical_accuracy=6.5,
                pronunciation=6.5,
                feedback="This is a mock evaluation. Please set up GROQ_API_KEY for real AI feedback.",
                suggestions=["Practice speaking more fluently", "Expand vocabulary range"]
            )
        
        prompt = f"""You are an expert IELTS examiner. Evaluate the following IELTS Speaking Part {submission.part} response.

Question: {submission.question}

Student Response (Transcript): {submission.transcript}

Please evaluate this response according to IELTS Speaking band descriptors and provide:
1. Overall band score (0-9, can use .5)
2. Fluency and Coherence score (0-9)
3. Lexical Resource score (0-9)
4. Grammatical Range and Accuracy score (0-9)
5. Pronunciation score (0-9) - based on text analysis of word choice and complexity
6. Detailed feedback explaining the scores
7. Specific suggestions for improvement

Respond in JSON format:
{{
    "score": <overall_score>,
    "fluency_coherence": <score>,
    "lexical_resource": <score>,
    "grammatical_accuracy": <score>,
    "pronunciation": <score>,
    "feedback": "<detailed_feedback>",
    "suggestions": ["<suggestion1>", "<suggestion2>", ...]
}}"""

        response = self.client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            response_format={"type": "json_object"}
        )
        
        import json
        result = json.loads(response.choices[0].message.content)
        
        return SpeakingFeedback(**result)
    
    async def transcribe_audio(self, audio_file) -> str:
        """Transcribe audio to text using Groq Whisper"""
        if not self.client:
            return "Mock transcription. Please set up GROQ_API_KEY for real transcription."
        
        # Save audio temporarily
        import tempfile
        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as tmp:
            content = await audio_file.read()
            tmp.write(content)
            tmp_path = tmp.name
        
        try:
            with open(tmp_path, "rb") as f:
                transcription = self.client.audio.transcriptions.create(
                    file=f,
                    model="whisper-large-v3",
                    language="en"
                )
            return transcription.text
        finally:
            import os
            os.unlink(tmp_path)
