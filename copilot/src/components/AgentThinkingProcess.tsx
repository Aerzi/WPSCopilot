/**
 * =============================================================================
 * AgentThinkingProcess - AI 思考过程（紧凑展示）
 * =============================================================================
 * 
 * 📍 设计理念：过程是手段，大纲才是目的
 * 
 * 把意图识别、任务规划、故事线构思等中间步骤合并为一个紧凑区块。
 * 生成完成后自动折叠，用户可手动展开查看。
 * 
 * 视觉层级：
 * - 生成中：展开显示实时思考过程
 * - 生成完：折叠为一行摘要，点击可展开
 * 
 * =============================================================================
 */

import { useState, useEffect } from 'react'
import {
  Brain,
  ChevronDown,
  ChevronRight,
  Check,
  Loader2,
  ScanSearch,
  Route,
  Lightbulb,
} from 'lucide-react'
import type { PhaseState } from '../types'

interface AgentThinkingProcessProps {
  /** 各阶段状态 (phase 0=意图, 1=规划, 2=故事线) */
  phases: Record<number, PhaseState>
  /** 当前执行到的阶段 */
  currentPhase: number
  /** 是否整体完成 (大纲已生成) */
  isComplete: boolean
  /** 是否正在加载 */
  loading: boolean
}

/** 单个思考步骤的紧凑展示 */
function ThinkingStep({
  icon: Icon,
  label,
  status,
  summary,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  status: 'pending' | 'running' | 'complete' | 'error'
  summary?: string
}) {
  return (
    <div className={`flex items-start gap-2.5 py-2 ${
      status === 'pending' ? 'opacity-40' : ''
    }`}>
      {/* 状态图标 */}
      <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
        status === 'complete' ? 'bg-[var(--color-success)] text-white' :
        status === 'running' ? 'bg-[var(--color-primary)] text-white' :
        'bg-[var(--color-border)] text-[var(--color-text-3)]'
      }`}>
        {status === 'complete' ? (
          <Check className="w-2.5 h-2.5" />
        ) : status === 'running' ? (
          <Loader2 className="w-2.5 h-2.5 animate-spin" />
        ) : (
          <Icon className="w-2.5 h-2.5" />
        )}
      </div>

      {/* 内容 */}
      <div className="flex-1 min-w-0">
        <div className={`text-xs font-medium ${
          status === 'complete' ? 'text-[var(--color-text-2)]' :
          status === 'running' ? 'text-[var(--color-primary)]' :
          'text-[var(--color-text-3)]'
        }`}>
          {label}
          {status === 'running' && (
            <span className="ml-1.5 text-[var(--color-text-3)] font-normal animate-pulse">处理中...</span>
          )}
        </div>
        {summary && status === 'complete' && (
          <p className="text-xs text-[var(--color-text-3)] mt-0.5 leading-relaxed line-clamp-2">
            {summary}
          </p>
        )}
      </div>
    </div>
  )
}

/**
 * 从阶段数据中提取一句话摘要
 */
function extractSummary(phase: number, data: Record<string, unknown> | null): string {
  if (!data) return ''

  if (phase === 0) {
    // 意图识别
    const scene = data.scene_name as string || ''
    const strategy = data.strategy as string || ''
    const analysis = data.analysis as string || ''
    if (scene && strategy) return `${scene} → ${strategy}${analysis ? ` · ${analysis}` : ''}`
    return analysis || ''
  }

  if (phase === 1) {
    // 任务规划
    const thought = data.thought as string || ''
    return thought
  }

  if (phase === 2) {
    // 故事线
    if (data.skipped) return data.reason as string || '已跳过'
    const coreHook = data.core_hook as string || ''
    const speakerRole = data.speaker_role as string || ''
    if (coreHook) return `${speakerRole ? speakerRole + ' · ' : ''}核心冲突: ${coreHook}`
    return speakerRole || ''
  }

  return ''
}

export function AgentThinkingProcess({
  phases,
  currentPhase,
  isComplete,
  loading,
}: AgentThinkingProcessProps) {
  // 生成完成后自动折叠
  const [expanded, setExpanded] = useState(true)

  useEffect(() => {
    if (isComplete) {
      // 完成后延迟折叠，让用户看到最后一步完成
      const timer = setTimeout(() => setExpanded(false), 800)
      return () => clearTimeout(timer)
    } else {
      setExpanded(true)
    }
  }, [isComplete])

  // 计算完成的步骤数
  const thinkingPhases = [0, 1, 2] // 意图识别、任务规划、故事线
  const completedCount = thinkingPhases.filter(p => phases[p]?.status === 'complete').length
  const totalCount = thinkingPhases.length
  const hasAnyActivity = thinkingPhases.some(p => phases[p]?.status !== 'pending')

  if (!hasAnyActivity && !loading) return null

  return (
    <div className={`rounded-xl border transition-all duration-300 ${
      isComplete
        ? 'bg-[var(--color-bg-2)] border-[var(--color-border-light)]'
        : 'bg-white border-[var(--color-primary)]/20 card-shadow'
    }`}>
      {/* ========== 折叠头部 ========== */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2.5 px-4 py-3 text-left hover:bg-black/[0.02] transition-colors rounded-xl"
      >
        {/* AI 图标 */}
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
          isComplete
            ? 'bg-[var(--color-success)]/10'
            : 'bg-gradient-to-br from-[var(--color-pink)]/10 to-[var(--color-purple)]/10'
        }`}>
          {loading && !isComplete ? (
            <Loader2 className="w-4 h-4 text-[var(--color-primary)] animate-spin" />
          ) : isComplete ? (
            <Check className="w-4 h-4 text-[var(--color-success)]" />
          ) : (
            <Brain className="w-4 h-4 text-[var(--color-primary)]" />
          )}
        </div>

        {/* 状态文字 */}
        <div className="flex-1 min-w-0">
          <span className={`text-sm font-medium ${
            isComplete ? 'text-[var(--color-text-2)]' : 'text-[var(--color-text)]'
          }`}>
            {loading && !isComplete
              ? 'AI 正在思考...'
              : isComplete
                ? `分析完成`
                : '思考过程'
            }
          </span>
          {isComplete && !expanded && (
            <span className="text-xs text-[var(--color-text-3)] ml-2">
              {extractSummary(0, phases[0]?.data)}
            </span>
          )}
        </div>

        {/* 进度 */}
        {!isComplete && loading && (
          <span className="text-[10px] text-[var(--color-text-3)] tabular-nums">
            {completedCount}/{totalCount}
          </span>
        )}

        {/* 展开/折叠图标 */}
        {expanded ? (
          <ChevronDown className="w-4 h-4 text-[var(--color-text-3)]" />
        ) : (
          <ChevronRight className="w-4 h-4 text-[var(--color-text-3)]" />
        )}
      </button>

      {/* ========== 展开的详细内容 ========== */}
      {expanded && (
        <div className="px-4 pb-3 border-t border-[var(--color-border-light)]">
          <div className="divide-y divide-[var(--color-border-light)]">
            {/* Phase 0: 意图识别 */}
            <ThinkingStep
              icon={ScanSearch}
              label="意图识别"
              status={phases[0]?.status || 'pending'}
              summary={extractSummary(0, phases[0]?.data)}
            />

            {/* Phase 1: 任务规划 */}
            <ThinkingStep
              icon={Brain}
              label="任务规划"
              status={phases[1]?.status || 'pending'}
              summary={extractSummary(1, phases[1]?.data)}
            />

            {/* Phase 2: 故事线构思 */}
            <ThinkingStep
              icon={Route}
              label="故事线构思"
              status={phases[2]?.status || 'pending'}
              summary={extractSummary(2, phases[2]?.data)}
            />
          </div>

          {/* 策略建议（来自规划阶段） */}
          {phases[1]?.status === 'complete' && phases[1]?.data?.strategy_hint && (
            <div className="mt-2 flex items-start gap-2 p-2 bg-amber-50/50 rounded-lg text-amber-700">
              <Lightbulb className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              <span className="text-[11px] leading-relaxed">
                {phases[1].data.strategy_hint as string}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

