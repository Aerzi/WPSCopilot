/**
 * =============================================================================
 * FileAnalysisResult 组件 - 文件解析结果展示
 * =============================================================================
 * 
 * 📍 对应 Agent: FileAnalystAgent 输出的 Context Packet
 * 📍 功能: 展示文件解析专家提取的核心信息
 * 📍 UI: 参考主流智能体的文件理解反馈交互
 * 
 * 展示内容:
 * 1. 文件摘要 - 一句话概述
 * 2. 核心洞察 - 3-5 个金句
 * 3. 关键数据 - 数字、百分比
 * 4. 故事线建议 - 推荐的 PPT 叙事角度
 * 5. 意图对齐 - 与用户需求的匹配度
 * 
 * =============================================================================
 */

import React, { useState } from 'react'
import { 
  FileText, 
  Lightbulb, 
  TrendingUp, 
  Compass, 
  Target, 
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Check,
  ExternalLink
} from 'lucide-react'
import type { FileAnalysisResult as FileAnalysisResultType, CoreInsight, KeyData, VisualHook } from '../types'

interface FileAnalysisResultProps {
  /** 解析结果 */
  result: FileAnalysisResultType
  /** 是否折叠 */
  collapsed?: boolean
  /** 切换折叠 */
  onToggleCollapse?: () => void
}

/**
 * 重要性标签颜色
 */
const IMPORTANCE_COLORS: Record<string, { bg: string; text: string }> = {
  high: { bg: 'bg-red-100', text: 'text-red-700' },
  medium: { bg: 'bg-yellow-100', text: 'text-yellow-700' },
  low: { bg: 'bg-gray-100', text: 'text-gray-600' },
}

/**
 * 相关度颜色
 */
const RELEVANCE_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  high: { bg: 'bg-green-100', text: 'text-green-700', label: '高度相关' },
  medium: { bg: 'bg-yellow-100', text: 'text-yellow-700', label: '部分相关' },
  low: { bg: 'bg-red-100', text: 'text-red-700', label: '相关度低' },
}

export function FileAnalysisResult({ result, collapsed = false, onToggleCollapse }: FileAnalysisResultProps) {
  const [expandedSection, setExpandedSection] = useState<string | null>(null)

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section)
  }

  // 解析失败
  if (!result.success) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
        <div className="flex items-center gap-2 text-red-700">
          <AlertTriangle className="w-4 h-4" />
          <span className="text-sm font-medium">文件解析失败</span>
        </div>
        {result.warnings?.length > 0 && (
          <p className="text-xs text-red-600 mt-1">{result.warnings[0]}</p>
        )}
      </div>
    )
  }

  const relevance = RELEVANCE_COLORS[result.intent_alignment?.relevance || 'medium']

  return (
    <div className="bg-gradient-to-br from-violet-50/50 to-blue-50/50 border border-violet-200/50 rounded-xl overflow-hidden">
      {/* 头部 - 文件摘要 */}
      <div 
        className="px-4 py-3 bg-gradient-to-r from-violet-500/10 to-blue-500/10 border-b border-violet-200/30 cursor-pointer"
        onClick={onToggleCollapse}
      >
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-[var(--color-text)]">文件解析完成</span>
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${relevance.bg} ${relevance.text}`}>
                {relevance.label}
              </span>
            </div>
            <p className="text-xs text-[var(--color-text-2)] truncate mt-0.5">
              {result.file_name}
            </p>
          </div>
          {onToggleCollapse && (
            <button className="p-1 text-[var(--color-text-3)] hover:text-[var(--color-text)] transition-colors">
              {collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* 内容区域 */}
      {!collapsed && (
        <div className="p-4 space-y-4">
          {/* 文件概述 */}
          <div className="flex items-start gap-2 p-3 bg-white/60 rounded-lg border border-violet-100">
            <FileText className="w-4 h-4 text-violet-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-[var(--color-text)] leading-relaxed">
              {result.file_summary || '文件解析完成'}
            </p>
          </div>

          {/* 核心洞察 */}
          {result.core_insights?.length > 0 && (
            <div>
              <button 
                onClick={() => toggleSection('insights')}
                className="flex items-center gap-2 w-full text-left mb-2"
              >
                <Lightbulb className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-semibold text-[var(--color-text)]">
                  核心洞察
                </span>
                <span className="text-[10px] text-[var(--color-text-3)] ml-auto">
                  {result.core_insights.length} 条
                </span>
                {expandedSection === 'insights' ? 
                  <ChevronUp className="w-3 h-3 text-[var(--color-text-3)]" /> :
                  <ChevronDown className="w-3 h-3 text-[var(--color-text-3)]" />
                }
              </button>
              
              <div className={`space-y-2 overflow-hidden transition-all ${
                expandedSection === 'insights' ? 'max-h-[500px]' : 'max-h-[120px]'
              }`}>
                {result.core_insights.slice(0, expandedSection === 'insights' ? undefined : 2).map((insight: CoreInsight, i: number) => {
                  const importance = IMPORTANCE_COLORS[insight.importance] || IMPORTANCE_COLORS.medium
                  return (
                    <div key={i} className="flex items-start gap-2 p-2.5 bg-white/80 rounded-lg border border-amber-100/50">
                      <span className={`flex-shrink-0 px-1.5 py-0.5 rounded text-[10px] font-medium ${importance.bg} ${importance.text}`}>
                        {i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-[var(--color-text)] leading-relaxed">
                          {insight.insight}
                        </p>
                        {insight.source && (
                          <p className="text-[10px] text-[var(--color-text-3)] mt-0.5 flex items-center gap-1">
                            <ExternalLink className="w-2.5 h-2.5" />
                            {insight.source}
                          </p>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* 关键数据 */}
          {result.key_data?.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <span className="text-xs font-semibold text-[var(--color-text)]">关键数据</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {result.key_data.slice(0, 4).map((data: KeyData, i: number) => (
                  <div key={i} className="p-2.5 bg-white/80 rounded-lg border border-green-100/50">
                    <p className="text-lg font-bold text-green-600">{data.value}</p>
                    <p className="text-[10px] text-[var(--color-text-2)] mt-0.5">{data.data}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 故事线建议 */}
          {result.story_suggestion?.angle && (
            <div className="p-3 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg border border-blue-100">
              <div className="flex items-center gap-2 mb-2">
                <Compass className="w-4 h-4 text-blue-500" />
                <span className="text-xs font-semibold text-[var(--color-text)]">故事线建议</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-start gap-2">
                  <span className="text-[10px] text-blue-600 font-medium flex-shrink-0 w-12">叙事角度</span>
                  <p className="text-xs text-[var(--color-text)]">{result.story_suggestion.angle}</p>
                </div>
                {result.story_suggestion.hook && (
                  <div className="flex items-start gap-2">
                    <span className="text-[10px] text-blue-600 font-medium flex-shrink-0 w-12">开场切入</span>
                    <p className="text-xs text-[var(--color-text)]">{result.story_suggestion.hook}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 视觉钩子 */}
          {result.visual_hooks?.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Target className="w-4 h-4 text-purple-500" />
                <span className="text-xs font-semibold text-[var(--color-text)]">PPT 建议引用</span>
              </div>
              <div className="space-y-1.5">
                {result.visual_hooks.map((hook: VisualHook, i: number) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-[var(--color-text-2)]">
                    <Check className="w-3 h-3 text-purple-500 flex-shrink-0" />
                    <span className="px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded text-[10px] font-medium">
                      {hook.type}
                    </span>
                    <span className="flex-1 truncate">{hook.description}</span>
                    {hook.suggested_page && (
                      <span className="text-[10px] text-[var(--color-text-3)]">{hook.suggested_page}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 意图匹配 & 缺失内容 */}
          {(result.intent_alignment?.matched_topics?.length > 0 || result.intent_alignment?.gaps?.length > 0) && (
            <div className="p-3 bg-white/60 rounded-lg border border-[var(--color-border)]">
              {result.intent_alignment.matched_topics?.length > 0 && (
                <div className="mb-2">
                  <span className="text-[10px] text-green-600 font-medium">✓ 匹配主题: </span>
                  <span className="text-xs text-[var(--color-text)]">
                    {result.intent_alignment.matched_topics.join('、')}
                  </span>
                </div>
              )}
              {result.intent_alignment.gaps?.length > 0 && (
                <div className="flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] text-amber-600 font-medium">缺失内容: </span>
                    <span className="text-xs text-[var(--color-text-2)]">
                      {result.intent_alignment.gaps.join('、')}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 警告信息 */}
          {result.warnings?.length > 0 && (
            <div className="flex items-start gap-2 p-2.5 bg-amber-50 rounded-lg border border-amber-200/50">
              <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
              <div className="space-y-0.5">
                {result.warnings.map((warning, i) => (
                  <p key={i} className="text-xs text-amber-700">{warning}</p>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

