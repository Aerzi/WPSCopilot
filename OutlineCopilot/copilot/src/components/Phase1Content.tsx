/**
 * =============================================================================
 * Phase1Content - 意图识别与场景判定结果展示
 * =============================================================================
 * 
 * 📍 对应 Agent 阶段: Phase 0 - 意图识别 (identify_intent) — 永远最先执行
 * 📍 Agent 工具: identify_intent (SkillLibrary)
 * 
 * 功能说明:
 * - 展示 Agent 对用户输入的场景判定结果
 * - 显示识别出的场景类型（A/B/C）和执行策略
 * - 展示判定理由和提取的关键元素
 * 
 * 场景类型:
 * - 场景 A (模糊输入): 只有简短主题 → 脑暴模式
 * - 场景 B (碎片输入): 逻辑凌乱的长文 → 结构化模式
 * - 场景 C (成熟大纲): 结构已完整 → 尊重模式
 * 
 * =============================================================================
 */

import { ChevronRight } from 'lucide-react'

interface Phase1ContentProps {
  data: Record<string, unknown>
}

/**
 * 意图识别结果展示组件
 * 
 * @param data - Agent phase1_classify 返回的数据
 */
export function Phase1Content({ data }: Phase1ContentProps) {
  // 从 Agent 返回数据中提取字段
  const scene = data.scene as string
  const sceneName = data.scene_name as string
  const strategy = data.strategy as string
  const analysis = data.analysis as string
  const keyElements = (data.key_elements || []) as string[]

  return (
    <div className="space-y-3">
      {/* 场景标签和策略 */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
          场景 {scene}
        </span>
        <span className="text-xs text-[var(--color-text-2)]">{sceneName}</span>
        <ChevronRight className="w-3 h-3 text-[var(--color-text-3)]" />
        <span className="text-xs font-medium text-[var(--color-text)]">{strategy}</span>
      </div>
      
      {/* 判定理由 */}
      <p className="text-sm text-[var(--color-text-2)] leading-relaxed">{analysis}</p>
      
      {/* 关键元素标签 */}
      {keyElements.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {keyElements.map((el, i) => (
            <span 
              key={i} 
              className="px-2 py-0.5 bg-[var(--color-bg-2)] rounded text-xs text-[var(--color-text-2)]"
            >
              {el}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

