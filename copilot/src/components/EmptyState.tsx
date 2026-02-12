/**
 * =============================================================================
 * EmptyState - 空状态展示组件
 * =============================================================================
 * 
 * 📍 用途: Agent 未启动时的引导页面
 * 
 * 功能说明:
 * - 展示产品介绍和使用引导
 * - 显示 Agent SOP 三阶段流程预览
 * - 引导用户输入主题并开始生成
 * 
 * =============================================================================
 */

import { Brain, ChevronRight } from 'lucide-react'
import type { PhaseConfig } from '../types'

interface EmptyStateProps {
  /** 阶段配置列表 */
  phaseConfig: PhaseConfig[]
}

/**
 * 空状态展示组件
 * 
 * @param phaseConfig - Agent 三阶段配置
 */
export function EmptyState({ phaseConfig }: EmptyStateProps) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
      {/* 图标 */}
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--color-pink)]/10 to-[var(--color-purple)]/10 flex items-center justify-center mb-4">
        <Brain className="w-8 h-8 text-[var(--color-primary)]" />
      </div>
      
      {/* 标题 */}
      <h2 className="text-lg font-semibold text-[var(--color-text)] mb-1">
        智能大纲生成
      </h2>
      
      {/* 描述 */}
      <p className="text-sm text-[var(--color-text-3)] max-w-xs">
        输入你的 PPT 主题，AI 将通过三阶段 SOP 流程生成专业大纲
      </p>
      
      {/* 流程预览 */}
      <div className="flex items-center gap-3 mt-6 text-xs text-[var(--color-text-3)]">
        {phaseConfig.map((p, i) => (
          <div key={p.id} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="w-3 h-3" />}
            <p.Icon className="w-3.5 h-3.5" />
            <span>{p.name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

