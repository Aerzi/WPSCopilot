"""工具定义 - 按照 SOP 三阶段设计 + 文件解析专家 Agent"""

from typing import Any, Optional
from pydantic import BaseModel
from enum import Enum


class SceneType(str, Enum):
    """输入场景类型"""
    VAGUE = "vague"           # 场景A: 模糊输入 → 脑暴模式
    FRAGMENT = "fragment"     # 场景B: 碎片输入 → 结构化模式
    MATURE = "mature"         # 场景C: 成熟大纲 → 尊重模式


class ToolResult(BaseModel):
    """工具执行结果"""
    success: bool
    data: Any
    message: str = ""


# =============================================================================
# 文件解析专家 Agent (File Analyst Agent / The Investigator)
# =============================================================================
# 
# 📍 职责: 在主大纲 Agent 之前，对用户上传的文件进行深度理解
# 📍 输出: 结构化知识简报 (Context Packet)，传递给主大纲 Agent
#
# 工作流程:
# 1. 全文扫描 - 提取核心观点、关键数据、结论性图表
# 2. 意图对齐 - 将文件内容与用户意图交叉比对
# 3. 结构化压缩 - 转化为 PPT 友好的知识简报
# =============================================================================

class FileAnalystAgent:
    """文件解析专家 Agent - 专职处理文件理解"""
    
    def __init__(self, llm_client):
        self.llm = llm_client
    
    def analyze(self, file_content: str, user_intent: str, file_name: str = "") -> dict:
        """
        分析文件内容，生成结构化知识简报
        
        Args:
            file_content: 文件的文本内容
            user_intent: 用户的意图/需求描述
            file_name: 文件名（可选）
            
        Returns:
            Context Packet - 传递给主大纲 Agent 的结构化简报
        """
        prompt = f"""你是一位专业的文档分析专家 (File Analyst)。你的任务是为 PPT 策划师提炼文件核心内容。

## 用户上传的文件
文件名: {file_name or "未知文件"}

### 文件内容
{file_content[:15000]}  # 限制长度避免超出 token

## 用户意图
{user_intent}

## 你的任务

### 1. 全文扫描
- 提取 3-5 个核心观点/金句
- 找出关键数据（数字、百分比、对比）
- 识别重要图表或表格的位置及含义

### 2. 意图对齐
- 分析用户意图与文件内容的关联度
- 找出文件中最符合用户需求的部分
- 标记文件中缺失但用户可能需要的内容

### 3. 故事线建议
- 基于文件内容，建议 PPT 的叙事角度
- 推荐从哪个观点切入最有说服力

请按以下 JSON 格式输出 [Context Packet]：
```json
{{
    "file_summary": "文件一句话概述",
    "core_insights": [
        {{"insight": "核心洞察1", "source": "来源/出处", "importance": "high/medium"}},
        {{"insight": "核心洞察2", "source": "来源/出处", "importance": "high/medium"}},
        {{"insight": "核心洞察3", "source": "来源/出处", "importance": "high/medium"}}
    ],
    "key_data": [
        {{"data": "关键数据描述", "value": "具体数值", "context": "数据背景"}},
        {{"data": "关键数据描述", "value": "具体数值", "context": "数据背景"}}
    ],
    "visual_hooks": [
        {{"type": "chart/table/image", "description": "建议在 PPT 中引用的视觉元素", "suggested_page": "建议放置页面"}}
    ],
    "story_suggestion": {{
        "angle": "建议的叙事角度",
        "hook": "推荐的开场切入点",
        "flow": "建议的故事流程概述"
    }},
    "intent_alignment": {{
        "relevance": "high/medium/low",
        "matched_topics": ["与用户意图匹配的主题"],
        "gaps": ["文件中缺失的内容，建议补充"]
    }},
    "warnings": ["任何需要提醒用户的注意事项"]
}}
```"""
        
        messages = [{"role": "user", "content": prompt}]
        response = self.llm.chat(messages)
        
        # 解析响应
        import json
        import re
        json_match = re.search(r'```(?:json)?\s*(\{.*?\})\s*```', response, re.DOTALL)
        if json_match:
            try:
                result = json.loads(json_match.group(1))
                result["success"] = True
                result["file_name"] = file_name
                return result
            except:
                pass
        
        # 兜底
        return {
            "success": False,
            "file_name": file_name,
            "file_summary": "文件解析完成",
            "core_insights": [],
            "key_data": [],
            "visual_hooks": [],
            "story_suggestion": {
                "angle": "",
                "hook": "",
                "flow": ""
            },
            "intent_alignment": {
                "relevance": "medium",
                "matched_topics": [],
                "gaps": []
            },
            "warnings": ["文件解析结果格式异常，请检查文件内容"],
            "raw_response": response
        }
    
    def generate_handover_context(self, analysis_result: dict, user_intent: str) -> str:
        """
        生成传递给主大纲 Agent 的上下文信息
        
        Args:
            analysis_result: analyze() 方法的返回结果
            user_intent: 用户的原始意图
            
        Returns:
            格式化的上下文字符串，可直接注入到主 Agent 的 prompt 中
        """
        if not analysis_result.get("success"):
            return ""
        
        context_lines = [
            "## [文件分析专家提供的上下文]",
            f"**文件概述:** {analysis_result.get('file_summary', '')}",
            "",
            "**核心洞察:**"
        ]
        
        for i, insight in enumerate(analysis_result.get("core_insights", [])[:5], 1):
            context_lines.append(f"  {i}. {insight.get('insight', '')} (重要性: {insight.get('importance', 'medium')})")
        
        context_lines.append("")
        context_lines.append("**关键数据:**")
        for data in analysis_result.get("key_data", [])[:3]:
            context_lines.append(f"  - {data.get('data', '')}: {data.get('value', '')}")
        
        story = analysis_result.get("story_suggestion", {})
        if story.get("angle"):
            context_lines.extend([
                "",
                "**建议故事线:**",
                f"  - 叙事角度: {story.get('angle', '')}",
                f"  - 开场切入: {story.get('hook', '')}",
            ])
        
        alignment = analysis_result.get("intent_alignment", {})
        gaps = alignment.get("gaps", [])
        if gaps:
            context_lines.extend([
                "",
                "**[Warning] 文件缺失内容:**",
                *[f"  - {gap}" for gap in gaps[:3]]
            ])
        
        context_lines.extend([
            "",
            f"**用户原始需求:** {user_intent}"
        ])
        
        return "\n".join(context_lines)


class SOPExecutor:
    """SOP 执行器 - 按阶段执行 PPT 大纲生成"""
    
    def __init__(self, llm_client):
        self.llm = llm_client
    
    # ========== 阶段一：意图识别与场景判定 ==========
    
    def phase1_classify(self, user_input: str) -> dict:
        """阶段一：判定输入类型"""
        prompt = f"""你是一位 PPT 演示顾问。请分析以下用户输入，判定其属于哪种场景：

## 用户输入
{user_input}

## 场景定义
- **场景 A (模糊输入)**: 只有简短主题，缺乏具体内容（如"关于 AI 的发展"）
- **场景 B (碎片输入)**: 有内容但逻辑凌乱，是一些零散的要点或长文
- **场景 C (成熟大纲)**: 结构已经完整，有清晰的章节划分

## 输出要求
请严格按以下 JSON 格式输出：
```json
{{
    "scene": "A/B/C",
    "scene_name": "模糊输入/碎片输入/成熟大纲",
    "strategy": "脑暴模式/结构化模式/尊重模式",
    "analysis": "判定理由（1-2句话）",
    "key_elements": ["从输入中提取的关键元素"]
}}
```"""
        
        messages = [{"role": "user", "content": prompt}]
        response = self.llm.chat(messages)
        
        # 解析响应
        import json
        import re
        json_match = re.search(r'```(?:json)?\s*(\{.*?\})\s*```', response, re.DOTALL)
        if json_match:
            try:
                return json.loads(json_match.group(1))
            except:
                pass
        
        # 兜底
        return {
            "scene": "A",
            "scene_name": "模糊输入",
            "strategy": "脑暴模式",
            "analysis": response[:200],
            "key_elements": []
        }
    
    # ========== 阶段二：心路历程与故事线梳理 ==========
    
    def phase2_storyline(self, user_input: str, scene_info: dict) -> dict:
        """阶段二：构思故事线"""
        scene = scene_info.get("scene", "A")
        strategy = scene_info.get("strategy", "脑暴模式")
        
        # 场景C跳过故事线修改
        if scene == "C":
            return {
                "skipped": True,
                "reason": "成熟大纲无需重构故事线，仅做润色优化",
                "audience_analysis": "保持原有受众定位",
                "emotion_curve": "保持原有情绪设计",
                "core_hook": "保持原有核心论点"
            }
        
        prompt = f"""你是一位顶级 PPT 演示顾问。请为以下内容构思故事线。

## 用户输入
{user_input}

## 当前策略
{strategy}

## 请输出 [演讲者心路历程]

### 1. 受众心理分析
- 听众现在在想什么？
- 他们最关心什么痛点？
- 他们期望从演讲中获得什么？

### 2. 情绪曲线设计
设计从"引起好奇"到"展示方案"最后到"呼吁行动"的情绪递进：
- 开场钩子（如何抓住注意力）
- 痛点共鸣（如何引发共情）
- 方案亮点（如何展示价值）
- 行动号召（如何推动决策）

### 3. 核心冲突 (The Hook)
本次演讲要解决的一个核心矛盾是什么？

请按以下 JSON 格式输出：
```json
{{
    "speaker_role": "演讲者身份设定",
    "audience_analysis": {{
        "current_thoughts": "听众当前想法",
        "pain_points": ["痛点1", "痛点2"],
        "expectations": "听众期望"
    }},
    "emotion_curve": {{
        "opening_hook": "开场钩子",
        "pain_resonance": "痛点共鸣",
        "solution_highlight": "方案亮点",
        "call_to_action": "行动号召"
    }},
    "core_hook": "核心矛盾/冲突点"
}}
```"""
        
        messages = [{"role": "user", "content": prompt}]
        response = self.llm.chat(messages)
        
        # 解析响应
        import json
        import re
        json_match = re.search(r'```(?:json)?\s*(\{.*?\})\s*```', response, re.DOTALL)
        if json_match:
            try:
                result = json.loads(json_match.group(1))
                result["skipped"] = False
                return result
            except:
                pass
        
        return {
            "skipped": False,
            "raw_response": response,
            "speaker_role": "演讲者",
            "audience_analysis": {"current_thoughts": "", "pain_points": [], "expectations": ""},
            "emotion_curve": {},
            "core_hook": ""
        }
    
    # ========== 阶段三：大纲生成 ==========
    
    def phase3_generate(self, user_input: str, scene_info: dict, storyline: dict) -> dict:
        """阶段三：生成结构化大纲"""
        scene = scene_info.get("scene", "A")
        
        # 根据场景调整策略
        if scene == "A":
            strategy_instruction = """
## 脑暴模式指令
由于输入较为模糊，请自动补充以下标准模块：
- 行业背景介绍
- 痛点/问题分析
- 解决方案/核心观点
- 案例/数据支撑
- 未来展望/行动号召
"""
        elif scene == "B":
            strategy_instruction = """
## 结构化模式指令
由于输入是碎片化的，请使用 MECE 原则（相互独立，完全穷尽）：
- 对信息进行逻辑分类
- 剔除冗余，保留硬核数据
- 确保不漏掉用户输入的关键信息
- 建立清晰的逻辑链条
"""
        else:  # scene == "C"
            strategy_instruction = """
## 尊重模式指令
由于输入已是成熟大纲，请严格遵守：
- 禁止删减原有内容
- 仅优化视觉标题（转化为结论式标题）
- 将长句转化为适合 PPT 展示的短句
- 保持原有逻辑框架不变
"""
        
        # 故事线上下文
        storyline_context = ""
        if not storyline.get("skipped"):
            storyline_context = f"""
## 故事线设计
- 演讲者身份：{storyline.get('speaker_role', '')}
- 核心冲突：{storyline.get('core_hook', '')}
- 情绪曲线：开场钩子 → 痛点共鸣 → 方案亮点 → 行动号召
"""
        
        prompt = f"""你是一位顶级 PPT 演示顾问。请生成 PPT 大纲。

## 用户输入
{user_input}

{strategy_instruction}

{storyline_context}

## 输出标准
大纲必须为"PPT 视觉化"服务，每页都要考虑视觉呈现：

### 1. 标题要求
必须是"结论式标题"（不是描述性标题）
- ❌ 错误示例：市场现状
- ✅ 正确示例：市场已进入存量竞争时代

### 2. 故事线节点
每页必须明确属于哪个故事线阶段：
- 开篇引入（第1-2页）：封面、问题抛出
- 背景铺垫（第3-5页）：现状分析、痛点共鸣
- 核心论述（中间页）：方案展示、价值论证
- 收尾升华（最后1-2页）：总结、行动号召

### 3. 视觉规格
根据内容特点选择合适的布局和元素：
- layout_type: 左右分栏 / 居中对齐 / 满版背景图 / 列表模式 / 时间线 / 对比双栏
- style_hint: 商务简约 / 科技感 / 极简数据流 / 温暖故事风 / 冲击力强
- elements: 图片(image)、表格(table)、图表(chart)、图标列表(icon_list)等

请按以下 JSON 格式输出（注意每页都要有完整的视觉规格）：
```json
{{
    "title": "PPT 总标题",
    "total_pages": 8,
    "pages": [
        {{
            "page_index": 1,
            "story_line_node": "开篇引入",
            "one_line_summary": "一句话概述本页的核心结论",
            "content": {{
                "title": "结论式标题",
                "key_points": ["要点1", "要点2", "要点3"],
                "speaker_notes": "此处演讲的心路历程与引导词"
            }},
            "visual_spec": {{
                "layout_type": "居中对齐",
                "style_hint": "科技感",
                "elements": [
                    {{"type": "image", "description": "具体描述需要什么样的图片", "position": "background"}}
                ]
            }}
        }},
        {{
            "page_index": 2,
            "story_line_node": "背景铺垫",
            "one_line_summary": "点明当前行业面临的核心挑战",
            "content": {{
                "title": "行业正在经历三大变革",
                "key_points": ["技术迭代加速", "用户需求升级", "竞争格局重塑"],
                "speaker_notes": "这里要用数据说话，语气坚定"
            }},
            "visual_spec": {{
                "layout_type": "列表模式",
                "style_hint": "商务简约",
                "elements": [
                    {{"type": "icon_list", "description": "三个变革配对应的图标", "count": 3}}
                ]
            }}
        }}
    ]
}}
```

请确保生成 6-12 页的完整大纲，每页都要有合理的视觉规格建议。"""
        
        messages = [{"role": "user", "content": prompt}]
        response = self.llm.chat(messages)
        
        # 解析响应
        import json
        import re
        json_match = re.search(r'```(?:json)?\s*(\{.*?\})\s*```', response, re.DOTALL)
        if json_match:
            try:
                return json.loads(json_match.group(1))
            except:
                pass
        
        # 兜底：返回原始响应
        return {
            "title": "PPT 大纲",
            "raw_outline": response,
            "pages": []
        }
