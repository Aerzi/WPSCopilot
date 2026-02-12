#!/usr/bin/env python3
"""
PPT大纲生成Agent - 多智能体协作架构

Agent 协作流程:
1. FileAnalystAgent (可选) - 文件解析专家，提取核心信息生成 Context Packet
2. SOPAgent - 主大纲生成 Agent，按三阶段 SOP 执行
   - 阶段一：意图识别与场景判定
   - 阶段二：心路历程与故事线梳理
   - 阶段三：大纲生成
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
from agent.tools import SOPExecutor, FileAnalystAgent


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
    phase: int      # 1, 2, 3
    phase_name: str # 阶段名称
    data: dict = {}


# ============ SOP Agent ============

class SOPAgent:
    """SOP 驱动的 Agent - 三阶段流程
    
    支持与 FileAnalystAgent 协作:
    - 如果提供了 file_context，会将其作为增强上下文注入到各阶段
    """
    
    PHASES = {
        1: {"name": "意图识别与场景判定", "icon": "classify"},
        2: {"name": "心路历程与故事线", "icon": "storyline"},
        3: {"name": "大纲生成", "icon": "generate"},
    }
    
    def __init__(self, config: LLMConfig | None = None):
        self.llm = LLMClient(config)
        self.executor = SOPExecutor(self.llm)
        self.file_analyst = FileAnalystAgent(self.llm)
    
    async def run(self, topic: str, file_context: dict | None = None) -> AsyncGenerator[PhaseEvent, None]:
        """执行三阶段 SOP 流程
        
        Args:
            topic: 用户输入的主题
            file_context: FileAnalystAgent 生成的 Context Packet (可选)
        """
        
        # 如果有文件上下文，生成增强的 topic
        enhanced_topic = topic
        if file_context and file_context.get("success"):
            handover_context = self.file_analyst.generate_handover_context(file_context, topic)
            if handover_context:
                enhanced_topic = f"{topic}\n\n{handover_context}"
        
        # ========== 阶段一：意图识别 ==========
        yield PhaseEvent(
            type="phase_start",
            phase=1,
            phase_name=self.PHASES[1]["name"],
            data={
                "description": "分析输入类型，判定执行策略",
                "has_file_context": file_context is not None and file_context.get("success", False)
            }
        )
        
        await asyncio.sleep(0.1)
        
        try:
            # 使用增强后的 topic（包含文件上下文）
            scene_info = self.executor.phase1_classify(enhanced_topic)
        except Exception as e:
            yield PhaseEvent(type="error", phase=1, phase_name="错误", data={"message": str(e)})
            return
        
        yield PhaseEvent(
            type="phase_complete",
            phase=1,
            phase_name=self.PHASES[1]["name"],
            data={
                "scene": scene_info.get("scene", "A"),
                "scene_name": scene_info.get("scene_name", "模糊输入"),
                "strategy": scene_info.get("strategy", "脑暴模式"),
                "analysis": scene_info.get("analysis", ""),
                "key_elements": scene_info.get("key_elements", [])
            }
        )
        
        await asyncio.sleep(0.1)
        
        # ========== 阶段二：故事线构思 ==========
        yield PhaseEvent(
            type="phase_start",
            phase=2,
            phase_name=self.PHASES[2]["name"],
            data={"description": "角色扮演，构思演讲者心路历程"}
        )
        
        await asyncio.sleep(0.1)
        
        try:
            # 使用增强后的 topic
            storyline = self.executor.phase2_storyline(enhanced_topic, scene_info)
        except Exception as e:
            yield PhaseEvent(type="error", phase=2, phase_name="错误", data={"message": str(e)})
            return
        
        yield PhaseEvent(
            type="phase_complete",
            phase=2,
            phase_name=self.PHASES[2]["name"],
            data=storyline
        )
        
        await asyncio.sleep(0.1)
        
        # ========== 阶段三：大纲生成 ==========
        yield PhaseEvent(
            type="phase_start",
            phase=3,
            phase_name=self.PHASES[3]["name"],
            data={"description": "生成 PPT 视觉化大纲"}
        )
        
        await asyncio.sleep(0.1)
        
        try:
            # 使用增强后的 topic
            outline = self.executor.phase3_generate(enhanced_topic, scene_info, storyline)
        except Exception as e:
            yield PhaseEvent(type="error", phase=3, phase_name="错误", data={"message": str(e)})
            return
        
        yield PhaseEvent(
            type="phase_complete",
            phase=3,
            phase_name=self.PHASES[3]["name"],
            data={"outline": outline}
        )
        
        # 完成
        yield PhaseEvent(
            type="done",
            phase=3,
            phase_name="完成",
            data={"outline": outline}
        )


# ============ FastAPI 应用 ============

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("[API] PPT Outline Agent (SOP Mode) started")
    yield
    print("[API] Shutdown")


app = FastAPI(
    title="PPT大纲生成Agent API",
    version="2.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

agent = SOPAgent()


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "service": "ppt-outline-agent", "version": "2.0.0"}


@app.post("/api/generate")
async def generate_outline(request: GenerateRequest):
    """生成PPT大纲 (SSE流式响应)
    
    如果请求中包含 file_context，会将其作为增强上下文传递给 Agent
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
    """调用 FileAnalystAgent 分析上传的文件
    
    返回 Context Packet，包含:
    - file_summary: 文件一句话概述
    - core_insights: 核心洞察列表
    - key_data: 关键数据
    - visual_hooks: 视觉钩子建议
    - story_suggestion: 故事线建议
    - intent_alignment: 意图对齐结果
    """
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
