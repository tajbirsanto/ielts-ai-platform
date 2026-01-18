from groq import Groq
from app.config import settings
import json
from typing import Dict, Any


class IELTSGrader:
    def __init__(self):
        self.client = Groq(api_key=settings.groq_api_key)
        
        self.writing_task1_prompt = """You are an expert IELTS examiner with years of experience grading Writing Task 1 responses.
        
Evaluate the following IELTS Academic Writing Task 1 response based on the official IELTS band descriptors:

TASK PROMPT:
{prompt}

STUDENT RESPONSE:
{response}

Grade this response on ALL FOUR criteria (each from 0-9, can use 0.5 increments):

1. **Task Achievement (TA)**: Does the response address the task requirements? Is there appropriate data selection and overview?

2. **Coherence and Cohesion (CC)**: Is the response logically organized? Are cohesive devices used effectively?

3. **Lexical Resource (LR)**: Is there a good range of vocabulary? Are words used accurately?

4. **Grammatical Range and Accuracy (GRA)**: Is there a variety of sentence structures? Are they accurate?

Provide your response in this exact JSON format:
{{
    "task_achievement": <score>,
    "coherence_cohesion": <score>,
    "lexical_resource": <score>,
    "grammatical_accuracy": <score>,
    "overall_score": <calculated average rounded to nearest 0.5>,
    "feedback": "<detailed paragraph explaining the scores and overall performance>",
    "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
    "improvements": ["<improvement 1>", "<improvement 2>", "<improvement 3>"],
    "sample_corrections": ["<original sentence> → <corrected sentence>"]
}}"""

        self.writing_task2_prompt = """You are an expert IELTS examiner with years of experience grading Writing Task 2 essays.

Evaluate the following IELTS Academic Writing Task 2 response based on the official IELTS band descriptors:

TASK PROMPT:
{prompt}

STUDENT RESPONSE:
{response}

Grade this response on ALL FOUR criteria (each from 0-9, can use 0.5 increments):

1. **Task Response (TR)**: Does the essay address all parts of the task? Is the position clear throughout?

2. **Coherence and Cohesion (CC)**: Is the essay logically organized with clear progression? Are paragraphs well-linked?

3. **Lexical Resource (LR)**: Is vocabulary sophisticated and used naturally? Are there collocations and less common words?

4. **Grammatical Range and Accuracy (GRA)**: Are complex structures used? Is there error-free sentence production?

Provide your response in this exact JSON format:
{{
    "task_response": <score>,
    "coherence_cohesion": <score>,
    "lexical_resource": <score>,
    "grammatical_accuracy": <score>,
    "overall_score": <calculated average rounded to nearest 0.5>,
    "feedback": "<detailed paragraph explaining the scores and overall performance>",
    "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
    "improvements": ["<improvement 1>", "<improvement 2>", "<improvement 3>"],
    "sample_corrections": ["<original sentence> → <corrected sentence>"]
}}"""

        self.speaking_prompt = """You are an expert IELTS examiner evaluating a Speaking test response.

Evaluate the following IELTS Speaking Part {part} response based on official band descriptors:

QUESTION:
{question}

STUDENT RESPONSE (Transcript):
{transcript}

Grade this response on ALL FOUR criteria (each from 0-9, can use 0.5 increments):

1. **Fluency and Coherence (FC)**: Is the speech fluent with logical flow? Are ideas connected well?

2. **Lexical Resource (LR)**: Is vocabulary varied and precise? Are idiomatic expressions used?

3. **Grammatical Range and Accuracy (GRA)**: Are sentence structures varied? Is grammar accurate?

4. **Pronunciation (P)**: Based on word choice and complexity, estimate pronunciation score. Consider vocabulary sophistication as an indicator.

Provide your response in this exact JSON format:
{{
    "fluency_coherence": <score>,
    "lexical_resource": <score>,
    "grammatical_accuracy": <score>,
    "pronunciation": <score>,
    "overall_score": <calculated average rounded to nearest 0.5>,
    "feedback": "<detailed paragraph explaining the scores and overall performance>",
    "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
    "improvements": ["<improvement 1>", "<improvement 2>", "<improvement 3>"],
    "model_answer": "<provide a band 8-9 level model answer for comparison>"
}}"""

    async def grade_writing(self, task_type: str, prompt: str, response: str) -> Dict[str, Any]:
        """Grade IELTS writing submission"""
        
        if task_type == "task1":
            system_prompt = self.writing_task1_prompt.format(prompt=prompt, response=response)
        else:
            system_prompt = self.writing_task2_prompt.format(prompt=prompt, response=response)
        
        try:
            completion = self.client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {
                        "role": "system",
                        "content": "You are an expert IELTS examiner. Always respond with valid JSON only."
                    },
                    {
                        "role": "user",
                        "content": system_prompt
                    }
                ],
                temperature=0.3,
                max_tokens=2000,
                response_format={"type": "json_object"}
            )
            
            result = json.loads(completion.choices[0].message.content)
            return result
            
        except Exception as e:
            # Return a fallback response if grading fails
            return {
                "task_achievement" if task_type == "task1" else "task_response": 0,
                "coherence_cohesion": 0,
                "lexical_resource": 0,
                "grammatical_accuracy": 0,
                "overall_score": 0,
                "feedback": f"Error during grading: {str(e)}. Please try again.",
                "strengths": [],
                "improvements": [],
                "sample_corrections": [],
                "error": True
            }

    async def grade_speaking(self, part: int, question: str, transcript: str) -> Dict[str, Any]:
        """Grade IELTS speaking submission"""
        
        system_prompt = self.speaking_prompt.format(
            part=part,
            question=question,
            transcript=transcript
        )
        
        try:
            completion = self.client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {
                        "role": "system",
                        "content": "You are an expert IELTS examiner. Always respond with valid JSON only."
                    },
                    {
                        "role": "user",
                        "content": system_prompt
                    }
                ],
                temperature=0.3,
                max_tokens=2000,
                response_format={"type": "json_object"}
            )
            
            result = json.loads(completion.choices[0].message.content)
            return result
            
        except Exception as e:
            return {
                "fluency_coherence": 0,
                "lexical_resource": 0,
                "grammatical_accuracy": 0,
                "pronunciation": 0,
                "overall_score": 0,
                "feedback": f"Error during grading: {str(e)}. Please try again.",
                "strengths": [],
                "improvements": [],
                "model_answer": "",
                "error": True
            }

    async def transcribe_audio(self, audio_file_path: str) -> str:
        """Transcribe audio using Groq Whisper"""
        try:
            with open(audio_file_path, "rb") as audio_file:
                transcription = self.client.audio.transcriptions.create(
                    file=audio_file,
                    model="whisper-large-v3",
                    language="en",
                    response_format="text"
                )
            return transcription
        except Exception as e:
            raise Exception(f"Transcription failed: {str(e)}")


# Singleton instance
grader = IELTSGrader()
