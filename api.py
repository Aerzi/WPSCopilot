#!/usr/bin/env python3
"""
PPT大纲生成Agent - 多智能体协作架构

Agent 协作流程:
1. FileAnalystAgent (可选) - 文件解析专家
2. PlanningAgent - 任务规划与编排
3. SkillLibrary - 具体的执行技能库
"""

import json
import asyncio
from typing import AsyncGenerator, Optional
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sse_starlette.sse import EventSourceResponse

from agent.llm import LLMClient, LLMConfig
from agent.core import AgentOrchestrator
from agent.tools import FileAnalystAgent


# ============ 数据模型 ============

class GenerateRequest(BaseModel):
    """生成请求"""
    topic: str
    file_context: Optional[dict] = None  # FileAnalystAgent 的输出 (Context Packet)


class FileAnalyzeRequest(BaseModel):
    """文件分析请求"""
    file_content: str
    file_name: str
    user_intent: str


class PhaseEvent(BaseModel):
    """阶段事件"""
    type: str       # phase_start | phase_progress | phase_complete | error | done
    phase: int      # 0=Planning, 1=Intent, 2=Storyline, 3=Outline
    phase_name: str # 阶段名称
    data: dict = {}


# ============ API Agent Wrapper ============

class APIAgent:
    """API 层的 Agent 包装器"""
    
    def __init__(self, config: LLMConfig | None = None):
        self.llm = LLMClient(config)
        self.orchestrator = AgentOrchestrator(self.llm)
        self.file_analyst = FileAnalystAgent(self.llm)
    
    async def run(self, topic: str, file_context: dict | None = None) -> AsyncGenerator[PhaseEvent, None]:
        """执行任务编排流程"""
        async for event in self.orchestrator.run(topic, file_context):
            yield PhaseEvent(
                type=event.get("type", "error"),
                phase=event.get("phase", 0),
                phase_name=event.get("phase_name", ""),
                data=event.get("data", {})
            )


# ============ FastAPI 应用 ============

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("[API] PPT Outline Agent (Goal-Driven Mode) started")
    yield
    print("[API] Shutdown")


app = FastAPI(
    title="PPT大纲生成Agent API",
    version="3.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

agent = APIAgent()


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "service": "ppt-outline-agent", "version": "3.0.0", "mode": "goal-driven"}


@app.post("/api/generate")
async def generate_outline(request: GenerateRequest):
    """生成PPT大纲 (SSE流式响应)
    
    触发 PlanningAgent 进行任务规划，然后动态调用 Skills
    """
    
    async def event_generator():
        async for event in agent.run(request.topic, request.file_context):
            yield {
                "event": event.type,
                "data": json.dumps(event.model_dump(), ensure_ascii=False)
            }
    
    return EventSourceResponse(event_generator())


@app.post("/api/analyze-file")
async def analyze_file(request: FileAnalyzeRequest):
    """调用 FileAnalystAgent 分析上传的文件"""
    try:
        result = agent.file_analyst.analyze(
            file_content=request.file_content,
            user_intent=request.user_intent,
            file_name=request.file_name
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
