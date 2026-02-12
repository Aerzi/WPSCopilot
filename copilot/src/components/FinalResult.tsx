/**
 * =============================================================================
 * FinalResult - 最终大纲结果展示
 * =============================================================================
 * 
 * 📍 对应 Agent 阶段: Phase 3 - 大纲生成 (最终输出)
 * 📍 Agent 工具: phase3_generate (完成后)
 * 
 * 功能说明:
 * - 展示 Agent 生成的完整 PPT 大纲
 * - 每页显示故事线节点、一句话概述、关键要点
 * - 展示视觉规格建议（布局、风格、元素）
 * - 支持一键复制大纲内容
 * 
 * 数据结构:
 * {
 *   title: "PPT 总标题",
 *   total_pages: 8,
 *   pages: [{
 *     page_index: 1,
 *     story_line_node: "开篇引入",
 *     one_line_summary: "一句话概述",
 *     content: { title, key_points, speaker_notes },
 *     visual_spec: { layout_type, style_hint, elements }
 *   }]
 * }
 * 
 * =============================================================================
 */

import { Check, Copy, List, Layout, Eye, Mic } from 'lucide-react'
import { parsePageData, getNodeColors, getElementIcon, formatPagesAsText } from '../utils/pageParser'

interface FinalResultProps {
  outline: Record<string, unknown>
}

/**
 * 最终大纲结果展示组件
 * 
 * @param outline - Agent 生成的完整大纲数据
 */
export function FinalResult({ outline }: FinalResultProps) {
  const title = outline.title as string
  const pages = (outline.pages || []) as Array<Record<string, unknown>>
  const rawOutline = outline.raw_outline as string

  /**
   * 复制大纲到剪贴板
   */
  const copyToClipboard = () => {
    const text = pages.length > 0
      ? formatPagesAsText(pages)
      : rawOutline || JSON.stringify(outline, null, 2)
    navigator.clipboard.writeText(text)
  }

  return (
    <div className="bg-white rounded-xl border border-[var(--color-success)]/30 overflow-hidden card-shadow">
      {/* ========== 头部 ========== */}
      <div className="flex items-center gap-2 px-4 py-3 bg-[var(--color-success)]/5 border-b border-[var(--color-success)]/10">
        <Check className="w-4 h-4 text-[var(--color-success)]" />
        <span className="text-sm font-medium text-[var(--color-success)]">生成完成</span>
        <span className="text-xs text-[var(--color-text-3)]">共 {pages.length} 页</span>
        <button 
          onClick={copyToClipboard} 
          className="ml-auto flex items-center gap-1 px-2.5 py-1 bg-white border border-[var(--color-border)] rounded-lg text-xs text-[var(--color-text-2)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors"
        >
          <Copy className="w-3 h-3" /> 复制
        </button>
      </div>
      
      {/* ========== 内容区域 ========== */}
      <div className="p-4">
        {pages.length > 0 ? (
          <div className="space-y-4">
            {/* 总标题 */}
            <h3 className="text-base font-semibold text-[var(--color-text)]">{title}</h3>
            
            {/* 页面列表 */}
            <div className="space-y-4">
              {pages.map((page, i) => {
                const parsed = parsePageData(page)
                const nodeColors = getNodeColors(parsed.storyLineNode)
                
                return (
                  <div 
                    key={i} 
                    className={`rounded-xl border overflow-hidden animate-[fadeIn_0.3s_ease-out] ${nodeColors.border}`}
                    style={{ animationDelay: `${i * 0.05}s`, animationFillMode: 'backwards' }}
                  >
                    {/* 页面头部 */}
                    <div className={`flex items-center gap-2 px-4 py-2.5 ${nodeColors.bg} border-b ${nodeColors.border}`}>
                      {/* 页码 */}
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold bg-white ${nodeColors.text} shadow-sm`}>
                        P{parsed.pageIndex}
                      </span>
                      {/* 故事线节点标签 */}
                      {parsed.storyLineNode && (
                        <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${nodeColors.bg} ${nodeColors.text} border ${nodeColors.border}`}>
                          {parsed.storyLineNode}
                        </span>
                      )}
                      {/* 页面标题 */}
                      <span className="text-sm font-semibold text-[var(--color-text)] flex-1 truncate">
                        {parsed.title}
                      </span>
                    </div>
                    
                    {/* 页面内容 */}
                    <div className="p-4 bg-white">
                      {/* 一句话概述 */}
                      {parsed.oneLineSummary && (
                        <div className="mb-3 px-3 py-2 bg-[var(--color-bg-2)] rounded-lg border-l-3 border-[var(--color-primary)]">
                          <p className="text-sm text-[var(--color-text)] leading-relaxed">
                            {parsed.oneLineSummary}
                          </p>
                        </div>
                      )}
                      
                      {/* 关键要点 */}
                      {parsed.keyPoints.length > 0 && (
                        <div className="mb-3">
                          <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-3)] mb-2">
                            <List className="w-3.5 h-3.5" />
                            <span className="font-medium">关键要点</span>
                          </div>
                          <ul className="space-y-1.5 ml-1">
                            {parsed.keyPoints.map((point, j) => (
                              <li key={j} className="text-sm text-[var(--color-text-2)] flex items-start gap-2">
                                <span className="text-[var(--color-primary)] mt-1 text-xs">●</span>
                                {point}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      {/* 视觉规格 */}
                      {parsed.visualSpec && (
                        <div className="mb-3 p-3 bg-gradient-to-r from-[var(--color-primary)]/5 to-transparent rounded-lg">
                          <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-3)] mb-2">
                            <Eye className="w-3.5 h-3.5" />
                            <span className="font-medium">视觉规格</span>
                          </div>
                          
                          {/* 布局和风格标签 */}
                          <div className="flex flex-wrap gap-2 mb-2">
                            {parsed.visualSpec.layout_type && (
                              <span className="inline-flex items-center gap-1 px-2 py-1 bg-white rounded text-xs text-[var(--color-text-2)] border border-[var(--color-border-light)]">
                                <Layout className="w-3 h-3" />
                                {parsed.visualSpec.layout_type}
                              </span>
                            )}
                            {parsed.visualSpec.style_hint && (
                              <span className="inline-flex items-center gap-1 px-2 py-1 bg-white rounded text-xs text-[var(--color-text-2)] border border-[var(--color-border-light)]">
                                ✨ {parsed.visualSpec.style_hint}
                              </span>
                            )}
                          </div>
                          
                          {/* 视觉元素列表 */}
                          {parsed.visualSpec.elements?.length > 0 && (
                            <div className="space-y-1.5">
                              {parsed.visualSpec.elements.map((el, k) => {
                                const IconComponent = getElementIcon(el.type)
                                return (
                                  <div key={k} className="flex items-start gap-2 text-xs text-[var(--color-text-2)]">
                                    <IconComponent className="w-3.5 h-3.5 mt-0.5 text-[var(--color-primary)]" />
                                    <span>
                                      <strong className="text-[var(--color-text)]">{String(el.type)}</strong>
                                      {el.description ? `: ${String(el.description)}` : ''}
                                      {el.position ? ` (${String(el.position)})` : ''}
                                      {el.chart_type ? ` - ${String(el.chart_type)}` : ''}
                                    </span>
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      )}
                      
                      {/* 演讲备注 */}
                      {parsed.speakerNotes && (
                        <div className="pt-2 border-t border-[var(--color-border-light)]">
                          <div className="flex items-start gap-2">
                            <Mic className="w-3.5 h-3.5 mt-0.5 text-[var(--color-text-3)]" />
                            <p className="text-xs text-[var(--color-text-3)] italic leading-relaxed">
                              {parsed.speakerNotes}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : rawOutline ? (
          // 纯文本大纲
          <pre className="text-sm text-[var(--color-text)] whitespace-pre-wrap leading-relaxed">
            {rawOutline}
          </pre>
        ) : (
          // JSON 兜底
          <pre className="text-xs text-[var(--color-text-3)] overflow-auto">
            {JSON.stringify(outline, null, 2)}
          </pre>
        )}
      </div>
    </div>
  )
}

