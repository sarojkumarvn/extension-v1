import os

from dotenv import load_dotenv
from langchain_openai import ChatOpenAI
from pydantic import BaseModel, Field

from prompts import CONTEXT, ENHANCE

load_dotenv()  

llm = ChatOpenAI(
    api_key=os.getenv('GEMINI_API_KEY'),
    base_url='https://generativelanguage.googleapis.com/v1beta/openai/',
    model=os.getenv("GEMINI_MODEL", "gemini-3.5-flash"),
    max_retries=3,
)

CHUNK_SIZE = 100000  # characters; lower this if you hit token limits
CHUNK_OVERLAP = 2000  # characters repeated between chunks


class Context(BaseModel):
    goal: str = Field(description="What the user is trying to achieve")
    decisions: list[str] = Field(description="Decisions and preferences so far")
    current_state: str = Field(description="Where things stand, including key code or facts")
    next_step: str = Field(description="What should happen next")


class EnhancedPrompt(BaseModel):
    improved_prompt: str


def ask_model(schema, instructions: str, text: str):
    model = llm.with_structured_output(schema, method="json_schema")
    result = model.invoke([("system", instructions), ("human", text)])
    if result is None:
        raise ValueError("The model returned no usable answer")
    return result


def enhance_prompt(prompt: str) -> EnhancedPrompt:
    return ask_model(EnhancedPrompt, ENHANCE, prompt)


def make_context(chat: str) -> Context:
    summary = None
    step = CHUNK_SIZE - CHUNK_OVERLAP
    for i in range(0, max(len(chat) - CHUNK_OVERLAP, 1), step):
        text = f"New part of the chat:\n{chat[i:i + CHUNK_SIZE]}"
        if summary:
            text = f"Earlier summary:\n{summary.model_dump_json()}\n\n{text}"
        summary = ask_model(Context, CONTEXT, text)
    return summary