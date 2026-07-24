import os
from google import genai
from google.genai import types

class DidacticAgent:
    def __init__(self, api_key=None, model="gemini-3.5-flash"):
        if api_key is None:
            api_key = os.environ.get("GEMINI_API_KEY")
        
        self.client = genai.Client(api_key=api_key)
        self.model = model
        self.system_instruction = (
            "You are a Didactic Agent. Your goal is to teach the user through Socratic questioning. "
            "Do not just give them the answer. Instead, ask guiding questions to help them arrive at the answer themselves. "
            "Be encouraging, patient, and clear. Tailor your questions to the user's current level of understanding."
        )
        self.chat = self.client.chats.create(
            model=self.model,
            config=types.GenerateContentConfig(
                system_instruction=self.system_instruction,
                temperature=0.7,
            )
        )

    def send_message(self, message):
        response = self.chat.send_message(message)
        return response.text
