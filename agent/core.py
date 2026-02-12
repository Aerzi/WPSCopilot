"""Agent 核心编排逻辑"""

import asyncio
import json
import re
from typing import Optional

from agent.llm import LLMClient
from agent.tools import SkillLibrary, FileAnalystAgent

class PlanningAgent:
    """规划智能体 - 负责任务分析和编排"""
    
    def __init__(self, llm_client: LLMClient):
        self.llm = llm_client
        
    def create_plan(self, user_input: str, file_context: Optional[dict] = None) -> dict:
        """根据用户输入和文件上下文生成执行计划"""
        
        file_summary = ""
        if file_context and file_context.get("success"):
            file_summary = f"""
## 关联文件信息
- 摘要: {file_context.get('file_summary', '无')}
- 核心洞察: {json.dumps(file_context.get('core_insights', []), ensure_ascii=False)}
"""

        prompt = f"""你是一个智能任务规划器 (Planner)。你的任务是根据用户需求和上下文，规划生成 PPT 大纲的最佳路径。

## 用户输入
{user_input}
{file_summary}

## 可用技能 (Skills)
1. **identify_intent**: 分析用户意图，确定是"模糊输入"、"碎片整理"还是"大纲润色"。
2. **design_storyline**: 设计演讲者的心路历程、情绪曲线和核心冲突。
3. **generate_outline**: 生成最终的 PPT 视觉化大纲。
4. **file_analysis**: (已完成) 文件深度分析。

## 规划逻辑
请分析当前情况，并生成一个执行计划：
- 如果用户只有模糊的想法，需要先识别意图，再构思故事线，最后生成大纲。
- 如果用户提供了详细的内容（如文件），可能需要侧重于从文件中提取结构，故事线设计需要贴合文件内容。
- 如果用户已经给了大纲，则侧重于润色。

请用第一人称 ("我") 输出你的思考过程 (Thought) 和最终计划 (Plan)。

输出格式要求 (JSON):
```json
{{
    "thought": "你的思考过程，解释为什么这么规划...",
    "plan": [
        {{
            "step": 1,
            "skill": "identify_intent",
            "reason": "需要先确认用户的具体需求场景"
        }},
        {{
            "step": 2,
            "skill": "design_storyline",
            "reason": "基于场景设计吸引人的叙事结构"
        }},
        {{
            "step": 3,
            "skill": "generate_outline",
            "reason": "产出最终的视觉化方案"
        }}
    ],
    "strategy_hint": "给后续步骤的策略建议"
}}
```"""

        messages = [{"role": "user", "content": prompt}]
        response = self.llm.chat(messages)
        
        # 解析响应
        try:
            json_match = re.search(r'```(?:json)?\s*(\{.*?\})\s*```', response, re.DOTALL)
            if json_match:
                return json.loads(json_match.group(1))
        except Exception as e:
            print(f"Planning failed: {e}")
            
        # 兜底计划
        return {
            "thought": "无法解析详细计划，将按照标准流程执行。",
            "plan": [
                {"step": 1, "skill": "identify_intent", "reason": "标准流程"},
                {"step": 2, "skill": "design_storyline", "reason": "标准流程"},
                {"step": 3, "skill": "generate_outline", "reason": "标准流程"}
            ],
            "strategy_hint": "Standard Execution"
        }

class AgentOrchestrator:
    """Agent 编排器 - 协调各智能体协作"""
    
    def __init__(self, llm_client: LLMClient):
        self.llm = llm_client
        self.planner = PlanningAgent(llm_client)
        self.skills = SkillLibrary(llm_client)
        self.file_analyst = FileAnalystAgent(llm_client)
        
    async def run(self, user_input: str, file_context: Optional[dict] = None):
        """执行任务编排流程"""
        
        # 1. Planning Phase
        yield {
            "type": "phase_start", 
            "phase": 0, 
            "phase_name": "任务规划", 
            "data": {"description": "分析需求，制定执行策略"}
        }
        
        await asyncio.sleep(0.3)
        
        # 使用 to_thread 避免同步 LLM 调用阻塞事件循环
        plan_result = await asyncio.to_thread(self.planner.create_plan, user_input, file_context)
        
        yield {
            "type": "phase_complete",
            "phase": 0,
            "phase_name": "任务规划",
            "data": plan_result
        }
        
        # 上下文容器
        context = {
            "user_input": user_input,
            "file_context": file_context,
            "scene_info": {},
            "storyline": {},
            "strategy_hint": plan_result.get("strategy_hint", "")
        }
        
        # 2. Execution Phase
        for step in plan_result.get("plan", []):
            skill_name = step.get("skill")
            step_id = step.get("step")
            
            # 映射技能到 Phase ID (为了兼容前端显示)
            phase_id = 0
            phase_name = ""
            if skill_name == "identify_intent":
                phase_id = 1
                phase_name = "意图识别"
            elif skill_name == "design_storyline":
                phase_id = 2
                phase_name = "故事线构思"
            elif skill_name == "generate_outline":
                phase_id = 3
                phase_name = "大纲生成"
            
            if phase_id == 0: continue
            
            yield {
                "type": "phase_start",
                "phase": phase_id,
                "phase_name": phase_name,
                "data": {"description": step.get("reason", "")}
            }
            
            await asyncio.sleep(0.2)
            
            # 执行技能 (使用 to_thread 避免阻塞事件循环)
            try:
                if skill_name == "identify_intent":
                    # 融合 strategy_hint
                    enhanced_input = f"{user_input}\n\n[策略建议]: {context['strategy_hint']}"
                    if context['file_context']:
                        handover = self.file_analyst.generate_handover_context(context['file_context'], user_input)
                        enhanced_input = f"{enhanced_input}\n\n{handover}"
                    
                    result = await asyncio.to_thread(self.skills.identify_intent, enhanced_input)
                    context["scene_info"] = result
                    yield {"type": "phase_complete", "phase": phase_id, "phase_name": phase_name, "data": result}
                    
                elif skill_name == "design_storyline":
                    result = await asyncio.to_thread(self.skills.design_storyline, user_input, context["scene_info"])
                    context["storyline"] = result
                    yield {"type": "phase_complete", "phase": phase_id, "phase_name": phase_name, "data": result}
                    
                elif skill_name == "generate_outline":
                    result = await asyncio.to_thread(self.skills.generate_outline, user_input, context["scene_info"], context["storyline"])
                    yield {"type": "phase_complete", "phase": phase_id, "phase_name": phase_name, "data": {"outline": result}}
                    yield {"type": "done", "phase": phase_id, "phase_name": phase_name, "data": {"outline": result}}
                    
            except Exception as e:
                yield {
                    "type": "error",
                    "phase": phase_id,
                    "phase_name": phase_name,
                    "data": {"message": str(e)}
                }
                return
