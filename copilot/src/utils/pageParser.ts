/**
 * =============================================================================
 * PPT Copilot - 页面数据解析工具
 * =============================================================================
 * 
 * 📍 对应 Agent 阶段: Phase 3 - 大纲生成
 * 📍 Agent 工具: phase3_generate
 * 
 * 功能说明:
 * - 解析 Agent 返回的页面数据
 * - 兼容新旧两种数据格式
 * - 提取视觉规格和内容信息
 * 
 * 数据格式说明:
 * - 新格式: 包含 content, visual_spec, story_line_node 等详细字段
 * - 旧格式: 简单的 title, key_points, speaker_notes 结构
 * 
 * =============================================================================
 */

import type { ParsedPageData, VisualSpec, StorylineNodeColors } from '../types'
import type { LucideIcon } from 'lucide-react'
import { Image, Table, BarChart3, List } from 'lucide-react'

// ============================================================================
// 故事线节点颜色配置
// ============================================================================

/**
 * 故事线节点颜色映射
 * 用于根据节点类型设置卡片颜色
 */
export const STORYLINE_NODE_COLORS: Record<string, StorylineNodeColors> = {
  '开篇引入': { bg: 'bg-indigo-50', text: 'text-indigo-600', border: 'border-indigo-200' },
  '背景铺垫': { bg: 'bg-orange-50', text: 'text-orange-600', border: 'border-orange-200' },
  '核心论述': { bg: 'bg-violet-50', text: 'text-violet-600', border: 'border-violet-200' },
  '收尾升华': { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200' },
}

/**
 * 默认节点颜色（无法匹配时使用）
 */
export const DEFAULT_NODE_COLORS: StorylineNodeColors = {
  bg: 'bg-gray-50',
  text: 'text-gray-600',
  border: 'border-gray-200'
}

// ============================================================================
// 视觉元素图标映射
// ============================================================================

/**
 * 视觉元素类型到图标的映射
 */
export const ELEMENT_ICONS: Record<string, LucideIcon> = {
  'image': Image,
  'table': Table,
  'chart': BarChart3,
  'icon_list': List,
}

// ============================================================================
// 页面数据解析
// ============================================================================

/**
 * 解析页面数据 - 兼容新旧格式
 * 
 * @param page - Agent 返回的单页数据
 * @returns 统一格式的 ParsedPageData
 * 
 * 新格式结构:
 * {
 *   page_index: number,
 *   story_line_node: string,
 *   one_line_summary: string,
 *   content: { title, key_points, speaker_notes },
 *   visual_spec: { layout_type, style_hint, elements }
 * }
 * 
 * 旧格式结构:
 * {
 *   page_num: number,
 *   title: string,
 *   key_points: string[],
 *   speaker_notes?: string
 * }
 */
export function parsePageData(page: Record<string, unknown>): ParsedPageData {
  // ========== 新格式检测 ==========
  if (page.content && typeof page.content === 'object') {
    const content = page.content as Record<string, unknown>
    
    return {
      pageIndex: (page.page_index as number) || 0,
      storyLineNode: (page.story_line_node as string) || '',
      oneLineSummary: (page.one_line_summary as string) || '',
      title: (content.title as string) || '',
      keyPoints: (content.key_points as string[]) || [],
      speakerNotes: (content.speaker_notes as string) || '',
      visualSpec: page.visual_spec as VisualSpec | null,
    }
  }
  
  // ========== 旧格式兼容 ==========
  return {
    pageIndex: (page.page_num as number) || (page.page_index as number) || 0,
    storyLineNode: '',
    oneLineSummary: '',
    title: (page.title as string) || '',
    keyPoints: (page.key_points as string[]) || [],
    speakerNotes: (page.speaker_notes as string) || '',
    visualSpec: null,
  }
}

/**
 * 获取页面的节点颜色配置
 * 
 * @param storyLineNode - 故事线节点名称
 * @returns 颜色配置
 */
export function getNodeColors(storyLineNode: string): StorylineNodeColors {
  return STORYLINE_NODE_COLORS[storyLineNode] || DEFAULT_NODE_COLORS
}

/**
 * 获取视觉元素的图标组件
 * 
 * @param elementType - 元素类型
 * @returns Lucide 图标组件
 */
export function getElementIcon(elementType: string): LucideIcon {
  return ELEMENT_ICONS[elementType] || Image
}

/**
 * 格式化页面数据为可复制的文本
 * 
 * @param pages - 页面数据数组
 * @returns 格式化的文本
 */
export function formatPagesAsText(pages: Array<Record<string, unknown>>): string {
  return pages.map((p) => {
    const parsed = parsePageData(p)
    const lines: string[] = []
    
    lines.push(`P${parsed.pageIndex}. ${parsed.title}`)
    
    if (parsed.oneLineSummary) {
      lines.push(`   概述: ${parsed.oneLineSummary}`)
    }
    
    if (parsed.keyPoints.length > 0) {
      lines.push(...parsed.keyPoints.map(k => `   - ${k}`))
    }
    
    return lines.join('\n')
  }).join('\n\n')
}

