import asyncio
import json
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

import ai

app = FastAPI(title="Context Helper")

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"chrome-extension://.*",
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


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


@app.post("/context")
async def context(request: ChatRequest):
    async def stream():
        job = asyncio.create_task(asyncio.to_thread(ai.make_context, request.chat))
        while not job.done():
            yield " "
            await asyncio.wait({job}, timeout=10)
        try:
            yield job.result().model_dump_json()
        except Exception as error:
            print("AI call failed:", error)
            yield json.dumps({"error": "AI call failed. Try again in a minute."})

    return StreamingResponse(stream(), media_type="application/json")