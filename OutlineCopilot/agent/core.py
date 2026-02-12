"""
Agent 核心编排逻辑 - 意图驱动的动态规划

执行流程:
  Phase 0: 意图识别 (identify_intent) — 永远最先执行
      ↓
  Phase 1: 任务规划 (PlanningAgent) — 基于意图结果动态决策
      ↓
  Phase 2~N: 按计划执行剩余技能 (design_storyline / generate_outline ...)
"""

import asyncio
import json
import re
from typing import Optional

from agent.llm import LLMClient
from agent.tools import SkillLibrary, FileAnalystAgent


class PlanningAgent:
    """规划智能体 - 基于意图识别结果进行智能编排"""
    
    def __init__(self, llm_client: LLMClient):
        self.llm = llm_client
        
    def create_plan(
        self,
        user_input: str,
        scene_info: dict,
        file_context: Optional[dict] = None,
    ) -> dict:
        """
        根据意图识别结果 + 用户输入 + 文件上下文 → 生成执行计划
        
        关键改动: scene_info 是已经完成的意图识别结果，
        规划器不再猜测场景，而是基于事实来决策。
        """
        
        # 构建文件信息片段
        file_summary = ""
        if file_context and file_context.get("success"):
            file_summary = f"""
## 关联文件信息
- 摘要: {file_context.get('file_summary', '无')}
- 核心洞察: {json.dumps(file_context.get('core_insights', []), ensure_ascii=False)}
"""

        # 构建场景信息片段
        scene = scene_info.get("scene", "A")
        scene_name = scene_info.get("scene_name", "模糊输入")
        strategy = scene_info.get("strategy", "脑暴模式")
        analysis = scene_info.get("analysis", "")
        key_elements = json.dumps(scene_info.get("key_elements", []), ensure_ascii=False)

        prompt = f"""你是一个智能任务规划器 (Planner)。意图识别已经完成，请基于结果制定最佳执行路径。

## 用户原始输入
{user_input}
{file_summary}

## 意图识别结果（已完成）
- 场景类型: {scene} ({scene_name})
- 推荐策略: {strategy}
- 分析: {analysis}
- 关键要素: {key_elements}

## 可用技能 (Skills)
1. **design_storyline**: 设计演讲者的心路历程、情绪曲线和核心冲突。
2. **generate_outline**: 生成最终的 PPT 视觉化大纲。

注意: identify_intent 已经执行过了，不要再包含在计划中。

## 决策规则
- **场景 A (模糊输入)**: 需要 design_storyline → generate_outline（完整流程）
- **场景 B (碎片输入)**: 需要 design_storyline → generate_outline（整理逻辑后生成）
- **场景 C (成熟大纲)**: 可以跳过 design_storyline，直接 generate_outline（润色即可）
- 如果有文件上下文且内容丰富，故事线应贴合文件逻辑

请用第一人称 ("我") 输出你的思考过程和最终计划。

输出格式 (JSON):
```json
{{
    "thought": "我的分析和判断过程...",
    "plan": [
        {{
            "step": 1,
            "skill": "design_storyline 或 generate_outline",
            "reason": "为什么执行这一步"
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
            print(f"Planning parse failed: {e}")
            
        # 兜底计划 - 基于场景的默认策略
        if scene == "C":
            return {
                "thought": f"场景为 {scene_name}，大纲已成熟，直接进行润色优化。",
                "plan": [
                    {"step": 1, "skill": "generate_outline", "reason": "成熟大纲仅需润色"}
                ],
                "strategy_hint": "尊重原有结构，仅优化视觉标题和呈现"
            }
        else:
            return {
                "thought": f"场景为 {scene_name}，需要完整的故事线构思和大纲生成。",
                "plan": [
                    {"step": 1, "skill": "design_storyline", "reason": "构思叙事结构"},
                    {"step": 2, "skill": "generate_outline", "reason": "生成视觉化大纲"}
                ],
                "strategy_hint": f"执行策略: {strategy}"
            }


class AgentOrchestrator:
    """
    Agent 编排器 - 意图驱动的动态执行
    
    执行顺序:
    1. 意图识别 (Phase 0) — 始终先执行，理解用户需求
    2. 任务规划 (Phase 1) — 基于意图结果，动态决定后续步骤
    3. 按计划执行 (Phase 2/3) — 故事线构思 / 大纲生成
    """
    
    def __init__(self, llm_client: LLMClient):
        self.llm = llm_client
        self.planner = PlanningAgent(llm_client)
        self.skills = SkillLibrary(llm_client)
        self.file_analyst = FileAnalystAgent(llm_client)
        
    async def run(self, user_input: str, file_context: Optional[dict] = None):
        """执行意图驱动的编排流程"""
        
        # ============================================================
        # Phase 0: 意图识别 — 永远最先执行
        # ============================================================
        yield {
            "type": "phase_start", 
            "phase": 0, 
            "phase_name": "意图识别", 
            "data": {"description": "分析用户需求，判定输入场景"}
        }
        
        await asyncio.sleep(0.2)
        
        # 构建增强输入（融合文件上下文）
        enhanced_input = user_input
        if file_context:
            handover = self.file_analyst.generate_handover_context(file_context, user_input)
            if handover:
                enhanced_input = f"{user_input}\n\n{handover}"
        
        scene_info = await asyncio.to_thread(self.skills.identify_intent, enhanced_input)
        
        yield {
            "type": "phase_complete",
            "phase": 0,
            "phase_name": "意图识别",
            "data": scene_info
        }
        
        # ============================================================
        # Phase 1: 任务规划 — 基于意图识别结果动态决策
        # ============================================================
        yield {
            "type": "phase_start", 
            "phase": 1, 
            "phase_name": "任务规划", 
            "data": {"description": "基于意图分析，制定执行策略"}
        }
        
        await asyncio.sleep(0.2)
        
        plan_result = await asyncio.to_thread(
            self.planner.create_plan, user_input, scene_info, file_context
        )
        
        yield {
            "type": "phase_complete",
            "phase": 1,
            "phase_name": "任务规划",
            "data": plan_result
        }
        
        # ============================================================
        # Phase 2+: 按计划执行剩余技能
        # ============================================================
        context = {
            "user_input": user_input,
            "file_context": file_context,
            "scene_info": scene_info,
            "storyline": {},
            "strategy_hint": plan_result.get("strategy_hint", "")
        }
        
        for step in plan_result.get("plan", []):
            skill_name = step.get("skill")
            
            # 跳过已执行的意图识别
            if skill_name == "identify_intent":
                continue
            
            # 映射技能到 Phase ID
            phase_id = 0
            phase_name = ""
            if skill_name == "design_storyline":
                phase_id = 2
                phase_name = "故事线构思"
            elif skill_name == "generate_outline":
                phase_id = 3
                phase_name = "大纲生成"
            
            if phase_id == 0:
                continue
            
            yield {
                "type": "phase_start",
                "phase": phase_id,
                "phase_name": phase_name,
                "data": {"description": step.get("reason", "")}
            }
            
            await asyncio.sleep(0.2)
            
            # 执行技能
            try:
                if skill_name == "design_storyline":
                    # 融合 strategy_hint 到故事线设计
                    result = await asyncio.to_thread(
                        self.skills.design_storyline, 
                        f"{user_input}\n\n[策略建议]: {context['strategy_hint']}", 
                        context["scene_info"]
                    )
                    context["storyline"] = result
                    yield {
                        "type": "phase_complete", 
                        "phase": phase_id, 
                        "phase_name": phase_name, 
                        "data": result
                    }
                    
                elif skill_name == "generate_outline":
                    result = await asyncio.to_thread(
                        self.skills.generate_outline, 
                        user_input, 
                        context["scene_info"], 
                        context["storyline"]
                    )
                    yield {
                        "type": "phase_complete", 
                        "phase": phase_id, 
                        "phase_name": phase_name, 
                        "data": {"outline": result}
                    }
                    yield {
                        "type": "done", 
                        "phase": phase_id, 
                        "phase_name": phase_name, 
                        "data": {"outline": result}
                    }
                    
            except Exception as e:
                yield {
                    "type": "error",
                    "phase": phase_id,
                    "phase_name": phase_name,
                    "data": {"message": str(e)}
                }
                return
