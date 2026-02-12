/**
 * =============================================================================
 * PhaseCard - 阶段卡片容器组件
 * =============================================================================
 * 
 * 📍 用途: 包装 Agent SOP 各阶段的输出内容
 * 📍 适用阶段: Phase 1, Phase 2, Phase 3
 * 
 * 功能说明:
 * - 展示阶段标题和状态图标
 * - 根据阶段状态显示不同的样式（pending/running/complete/error）
 * - 运行中显示加载动画
 * 
 * =============================================================================
 */

import { Check, Loader2 } from 'lucide-react'
import type { PhaseState, PhaseConfig } from '../types'

interface PhaseCardProps {
  /** 阶段编号 (1/2/3) */
  phase: number
  /** 阶段配置 */
  config: PhaseConfig
  /** 阶段状态 */
  state: PhaseState
  /** 是否为当前活跃阶段 */
  isActive: boolean
  /** 子内容 */
  children: React.ReactNode
}

/**
 * 阶段卡片容器组件
 * 
 * 状态样式:
 * - complete: 绿色边框和背景
 * - running: 主色调边框和背景
 * - pending: 灰色边框
 */
export function PhaseCard({ phase, config, state, isActive, children }: PhaseCardProps) {
  return (
    <div className={`bg-white rounded-xl border overflow-hidden card-shadow animate-[fadeIn_0.3s] ${
      state.status === 'complete' ? 'border-[var(--color-success)]/30' :
      isActive ? 'border-[var(--color-primary)]/30' : 'border-[var(--color-border)]'
    }`}>
      {/* ========== 卡片头部 ========== */}
      <div className={`flex items-center gap-2 px-4 py-3 border-b ${
        state.status === 'complete' ? 'bg-[var(--color-success)]/5 border-[var(--color-success)]/10' :
        isActive ? 'bg-[var(--color-primary)]/5 border-[var(--color-primary)]/10' : 'bg-[var(--color-bg-2)] border-[var(--color-border)]'
      }`}>
        {/* 阶段编号/完成勾选 */}
        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
          state.status === 'complete' ? 'bg-[var(--color-success)] text-white' :
          isActive ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-border)] text-[var(--color-text-3)]'
        }`}>
          {state.status === 'complete' ? <Check className="w-3 h-3" /> : phase}
        </div>
        
        {/* 阶段图标 */}
        <config.Icon className={`w-4 h-4 ${
          state.status === 'complete' ? 'text-[var(--color-success)]' :
          isActive ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-3)]'
        }`} />
        
        {/* 阶段名称 */}
        <span className={`text-sm font-medium ${
          state.status === 'complete' ? 'text-[var(--color-success)]' :
          isActive ? 'text-[var(--color-primary)]' : 'text-[var(--color-text)]'
        }`}>
          {config.name}
        </span>
        
        {/* 加载动画 */}
        {isActive && <Loader2 className="w-3.5 h-3.5 ml-auto text-[var(--color-primary)] animate-spin" />}
      </div>
      
      {/* ========== 卡片内容 ========== */}
      <div className="p-4">
        {isActive && !state.data ? (
          // 运行中的占位动画
          <div className="flex items-center gap-2 text-sm text-[var(--color-text-3)]">
            <div className="flex gap-1">
              {[0, 1, 2].map(i => (
                <span 
                  key={i} 
                  className="ai-dot animate-[pulse-dot_1s_infinite]" 
                  style={{ animationDelay: `${i * 0.15}s` }} 
                />
              ))}
            </div>
            处理中...
          </div>
        ) : children}
      </div>
    </div>
  )
}

