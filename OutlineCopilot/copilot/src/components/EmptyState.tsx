/**
 * =============================================================================
 * EmptyState - 空状态展示组件
 * =============================================================================
 * 
 * 📍 用途: Agent 未启动时的引导页面
 * 📍 设计理念: 以交付物为中心，不强调过程
 * 
 * =============================================================================
 */

import { Sparkles } from 'lucide-react'

/**
 * 空状态展示组件 — 产品导向，不展示固定流程
 */
export function EmptyState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
      {/* 图标 */}
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--color-pink)]/10 to-[var(--color-purple)]/10 flex items-center justify-center mb-4">
        <Sparkles className="w-8 h-8 text-[var(--color-primary)]" />
      </div>
      
      {/* 标题 */}
      <h2 className="text-lg font-semibold text-[var(--color-text)] mb-2">
        PPT 大纲生成
      </h2>
      
      {/* 描述 - 聚焦产物 */}
      <p className="text-sm text-[var(--color-text-3)] max-w-sm leading-relaxed">
        输入主题或上传文件，AI 会分析你的需求并生成<br />
        <strong className="text-[var(--color-text-2)]">一份结构完整、可直接使用的 PPT 大纲</strong>
      </p>

      {/* 产物预期 */}
      <div className="mt-6 flex items-center gap-4 text-xs text-[var(--color-text-3)]">
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)]" />
          结论式标题
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-pink)]" />
          视觉布局建议
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-purple)]" />
          演讲备注
        </span>
      </div>
    </div>
  )
}
