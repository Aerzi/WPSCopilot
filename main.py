#!/usr/bin/env python3
"""
PPT大纲生成Agent - 入口文件

基于 ReAct 框架的极简实现
Thought -> Action -> Observation -> Thought (循环)

使用方法:
    python main.py "你的PPT主题"
    python main.py --simple "你的PPT主题"   # 简化模式
    python main.py --interactive            # 交互模式
"""

import sys
import argparse
from rich.console import Console
from rich.panel import Panel

from agent import OutlineAgent
from agent.llm import LLMConfig


console = Console()


def main():
    parser = argparse.ArgumentParser(
        description="PPT大纲生成Agent - 基于ReAct框架",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
示例:
    python main.py "2025年度工作总结汇报"
    python main.py --simple "人工智能发展趋势"
    python main.py --interactive
        """
    )
    
    parser.add_argument(
        "topic", 
        nargs="?", 
        help="PPT主题"
    )
    parser.add_argument(
        "--simple", "-s",
        action="store_true",
        help="使用简化模式（直接生成，不走完整ReAct循环）"
    )
    parser.add_argument(
        "--interactive", "-i",
        action="store_true",
        help="交互模式"
    )
    parser.add_argument(
        "--max-steps",
        type=int,
        default=10,
        help="Agent最大步数（防止死循环）"
    )
    
    args = parser.parse_args()
    
    # 打印Banner
    console.print(Panel.fit(
        "[bold cyan]🎯 PPT大纲生成Agent[/bold cyan]\n"
        "[dim]基于 ReAct 框架 | Thought → Action → Observation[/dim]",
        border_style="cyan"
    ))
    
    # 初始化Agent
    config = LLMConfig()
    agent = OutlineAgent(config)
    
    if args.interactive:
        # 交互模式
        run_interactive(agent, args.simple)
    elif args.topic:
        # 单次执行
        run_once(agent, args.topic, args.simple)
    else:
        # 没有参数，显示帮助
        parser.print_help()


def run_once(agent: OutlineAgent, topic: str, simple: bool = False):
    """单次执行"""
    console.print(f"\n[bold]主题:[/bold] {topic}\n")
    
    if simple:
        result = agent.run_simple(topic)
    else:
        result = agent.run(topic)
    
    # 输出最终结果
    console.print("\n" + "=" * 60)
    console.print("[bold green]📋 最终大纲:[/bold green]\n")
    console.print(result)


def run_interactive(agent: OutlineAgent, simple: bool = False):
    """交互模式"""
    console.print("\n[bold]进入交互模式[/bold] (输入 'quit' 或 'exit' 退出)\n")
    
    while True:
        try:
            topic = console.input("[bold cyan]请输入PPT主题 > [/bold cyan]").strip()
            
            if topic.lower() in ("quit", "exit", "q"):
                console.print("[dim]再见！[/dim]")
                break
            
            if not topic:
                continue
            
            if simple:
                agent.run_simple(topic)
            else:
                agent.run(topic)
            
            console.print("\n" + "-" * 40 + "\n")
            
        except KeyboardInterrupt:
            console.print("\n[dim]已中断[/dim]")
            break


if __name__ == "__main__":
    main()

