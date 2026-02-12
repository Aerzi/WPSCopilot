/**
 * =============================================================================
 * Phase3Content - 大纲生成预览
 * =============================================================================
 * 
 * 📍 对应 Agent 阶段: Phase 3 - 大纲生成 (Outline Generation)
 * 📍 Agent 工具: phase3_generate
 * 
 * 功能说明:
 * - 显示大纲生成的简要预览
 * - 在 Agent 执行过程中展示进度
 * - 完整结果由 FinalResult 组件展示
 * 
 * 输出标准:
 * - 标题要求: 必须是"结论式标题"
 * - 每页包含: title, key_points, speaker_notes, visual_spec
 * 
 * =============================================================================
 */

interface Phase3ContentProps {
  data: Record<string, unknown>
}

/**
 * 大纲生成预览组件
 * 
 * @param data - Agent phase3_generate 返回的数据
 */
export function Phase3Content({ data }: Phase3ContentProps) {
  const outline = data.outline as Record<string, unknown>
  
  // 无数据时不渲染
  if (!outline) return null
  
  const title = outline.title as string
  const pages = (outline.pages || []) as Array<Record<string, unknown>>

  return (
    <div className="space-y-2">
      {/* 大纲标题 */}
      <div className="text-sm font-medium text-[var(--color-text)]">{title}</div>
      {/* 页数统计 */}
      <div className="text-xs text-[var(--color-text-3)]">共 {pages.length} 页</div>
    </div>
  )
}

