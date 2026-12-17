from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

import ai

app = FastAPI(title="Context Helper")


class ChatRequest(BaseModel):
    chat: str = Field(min_length=1)


class PromptRequest(BaseModel):
    prompt: str = Field(min_length=1)


def run(task, text: str):
    try:
        return task(text)
    except Exception as error:
        print("AI call failed:", error)
        raise HTTPException(status_code=502, detail="AI call failed. Try again in a minute.")


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/enhance", response_model=ai.EnhancedPrompt)
def enhance(request: PromptRequest):
    return run(ai.enhance_prompt, request.prompt)


@app.post("/context", response_model=ai.Context)
def context(request: ChatRequest):
    return run(ai.make_context, request.chat)