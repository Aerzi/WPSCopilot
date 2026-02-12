"""LLM 客户端 - 封装原始 HTTP 请求"""

import httpx
import json
from typing import Generator, Any
from pydantic import BaseModel


class LLMConfig(BaseModel):
    """LLM 配置"""
    base_url: str = "http://10.213.47.79:1234/v1/chat/completions"
    model: str = "Doubao-Seed-1.8"
    api_key: str = "{BB949A92-3A7E-4850-B544-355E39048B24}"
    temperature: float = 0.2
    max_tokens: int = 4096


class LLMClient:
    """LLM 调用客户端 - 支持同步和流式输出"""
    
    def __init__(self, config: LLMConfig | None = None):
        self.config = config or LLMConfig()
        self.headers = {
            "Accept": "*/*",
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.config.api_key}",
        }
    
    def chat(self, messages: list[dict], stream: bool = False) -> str | Generator[str, None, None]:
        """发送聊天请求"""
        payload = {
            "model": self.config.model,
            "messages": messages,
            "temperature": self.config.temperature,
            "max_tokens": self.config.max_tokens,
            "stream": stream,
        }
        
        if stream:
            return self._stream_chat(payload)
        else:
            return self._sync_chat(payload)
    
    def _sync_chat(self, payload: dict) -> str:
        """同步请求"""
        with httpx.Client(timeout=120.0) as client:
            response = client.post(
                self.config.base_url,
                headers=self.headers,
                json=payload,
            )
            response.raise_for_status()
            data = response.json()
            return data["choices"][0]["message"]["content"]
    
    def _stream_chat(self, payload: dict) -> Generator[str, None, None]:
        """流式请求"""
        with httpx.Client(timeout=120.0) as client:
            with client.stream(
                "POST",
                self.config.base_url,
                headers=self.headers,
                json=payload,
            ) as response:
                response.raise_for_status()
                for line in response.iter_lines():
                    if line.startswith("data: "):
                        data = line[6:]
                        if data.strip() == "[DONE]":
                            break
                        try:
                            chunk = json.loads(data)
                            delta = chunk["choices"][0].get("delta", {})
                            if "content" in delta:
                                yield delta["content"]
                        except json.JSONDecodeError:
                            continue
    
    def chat_with_tools(self, messages: list[dict], tools: list[dict]) -> dict:
        """带工具定义的聊天 - 返回结构化决策"""
        # 构建带工具说明的系统提示
        tools_desc = self._format_tools_description(tools)
        
        system_msg = f"""你是一个PPT大纲生成助手。你需要按照ReAct框架思考和行动。

## 可用工具
{tools_desc}

## 响应格式
你必须严格按照以下JSON格式响应：
```json
{{
    "thought": "你的思考过程",
    "action": "工具名称（或 'finish' 表示完成）",
    "action_input": {{}} 
}}
```

如果action是"finish"，action_input应包含最终结果：
```json
{{
    "thought": "任务已完成的原因",
    "action": "finish",
    "action_input": {{"outline": "最终大纲内容"}}
}}
```
"""
        
        full_messages = [{"role": "system", "content": system_msg}] + messages
        
        response = self.chat(full_messages, stream=False)
        return self._parse_agent_response(response)
    
    def _format_tools_description(self, tools: list[dict]) -> str:
        """格式化工具描述"""
        lines = []
        for tool in tools:
            lines.append(f"### {tool['name']}")
            lines.append(f"描述: {tool['description']}")
            if tool.get('parameters'):
                lines.append(f"参数: {json.dumps(tool['parameters'], ensure_ascii=False, indent=2)}")
            lines.append("")
        return "\n".join(lines)
    
    def _parse_agent_response(self, response: str) -> dict:
        """解析Agent响应中的JSON"""
        import re
        
        # 尝试提取 JSON 代码块
        json_match = re.search(r'```(?:json)?\s*(\{.*?\})\s*```', response, re.DOTALL)
        if json_match:
            try:
                return json.loads(json_match.group(1))
            except json.JSONDecodeError:
                pass
        
        # 尝试直接解析整个响应
        try:
            return json.loads(response)
        except json.JSONDecodeError:
            pass
        
        # 兜底：返回一个思考结果
        return {
            "thought": response,
            "action": "think",
            "action_input": {"content": response}
        }

