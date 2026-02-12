/**
 * =============================================================================
 * PPT Copilot - 故事线解析工具
 * =============================================================================
 * 
 * 📍 对应 Agent 阶段: Phase 2 - 心路历程与故事线梳理
 * 📍 Agent 工具: phase2_storyline
 * 
 * 功能说明:
 * - 解析 Agent 返回的 emotion_curve 数据
 * - 将不同格式的故事线数据统一转换为 StorylineStep[]
 * - 智能匹配内容到对应的故事线阶段
 * 
 * 支持的数据格式:
 * 1. 对象格式: { opening_hook, pain_resonance, solution_highlight, call_to_action }
 * 2. 数组格式: ["步骤1", "步骤2", ...]
 * 3. 字符串格式: "1. 步骤1\n2. 步骤2\n..."
 * 
 * =============================================================================
 */

import type { StorylineStep, StorylineStageConfig, ColorConfig } from '../types'

// ============================================================================
// 故事线阶段配置
// ============================================================================

/**
 * 故事线阶段配置 - 对应 PPT 页面结构
 * 用于智能匹配 Agent 返回的内容到对应阶段
 */
export const STORYLINE_STAGE_CONFIG: StorylineStageConfig[] = [
  { 
    keywords: ['开场', '开局', '吸引', '钩子', '好奇', 'hook', '引言'], 
    label: '开篇引入', 
    icon: '📖', 
    pageHint: '第 1-2 页',
    description: '封面 & 问题抛出'
  },
  { 
    keywords: ['痛点', '问题', '困境', '现状', '沉默', '数据', '背景'], 
    label: '背景铺垫', 
    icon: '🔍', 
    pageHint: '第 3-5 页',
    description: '现状分析 & 痛点共鸣'
  },
  { 
    keywords: ['场景', '真实', '还原', '案例', '故事', '方案', '解决', '亮点', '优化', '聚焦', '核心'], 
    label: '核心论述', 
    icon: '💡', 
    pageHint: '第 6-10 页',
    description: '方案展示 & 价值论证'
  },
  { 
    keywords: ['行动', '呼吁', '下一步', '计划', '时间', 'Q1', 'Q2', '总结', '展望'], 
    label: '收尾升华', 
    icon: '🚀', 
    pageHint: '最后 1-2 页',
    description: '总结 & 行动号召'
  },
]

// ============================================================================
// 智能阶段匹配
// ============================================================================

/**
 * 根据内容智能匹配故事线阶段
 * @param content - 步骤内容
 * @param index - 步骤索引（用于兜底）
 * @returns 匹配的阶段配置
 */
export function inferStorylineStage(
  content: string, 
  index: number
): { label: string; icon: string; pageHint: string; description: string } {
  const lowerContent = content.toLowerCase()
  
  // 尝试关键词匹配
  for (const stage of STORYLINE_STAGE_CONFIG) {
    if (stage.keywords.some(kw => lowerContent.includes(kw))) {
      return { 
        label: stage.label, 
        icon: stage.icon, 
        pageHint: stage.pageHint, 
        description: stage.description 
      }
    }
  }
  
  // 默认阶段标签 - 根据位置推断
  const defaultLabels = [
    { label: '开篇引入', icon: '📖', pageHint: '第 1-2 页', description: '封面 & 问题抛出' },
    { label: '背景铺垫', icon: '🔍', pageHint: '第 3-5 页', description: '现状分析 & 痛点共鸣' },
    { label: '核心论述', icon: '💡', pageHint: '第 6-10 页', description: '方案展示 & 价值论证' },
    { label: '收尾升华', icon: '🚀', pageHint: '最后 1-2 页', description: '总结 & 行动号召' },
  ]
  
  return defaultLabels[index % defaultLabels.length]
}

// ============================================================================
// 故事线数据解析
// ============================================================================

/**
 * 解析故事线数据 - 支持多种格式
 * 
 * @param data - Agent 返回的 emotion_curve 数据
 * @returns 统一格式的 StorylineStep 数组
 */
export function parseStoryline(data: unknown): StorylineStep[] {
  if (!data) return []
  
  // ========== 格式1: 对象格式（预期的结构化数据）==========
  if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
    const obj = data as Record<string, string>
    const stepConfig = [
      { key: 'opening_hook', label: '开篇引入', icon: '📖', pageHint: '第 1-2 页', description: '封面 & 问题抛出' },
      { key: 'pain_resonance', label: '背景铺垫', icon: '🔍', pageHint: '第 3-5 页', description: '现状分析 & 痛点共鸣' },
      { key: 'solution_highlight', label: '核心论述', icon: '💡', pageHint: '第 6-10 页', description: '方案展示 & 价值论证' },
      { key: 'call_to_action', label: '收尾升华', icon: '🚀', pageHint: '最后 1-2 页', description: '总结 & 行动号召' },
    ]
    
    const result: StorylineStep[] = []
    
    // 按预定义顺序处理
    for (const step of stepConfig) {
      if (obj[step.key]) {
        result.push({ 
          title: step.label, 
          content: String(obj[step.key]), 
          icon: step.icon, 
          stepNum: result.length + 1,
          pageHint: step.pageHint,
          description: step.description
        })
      }
    }
    
    // 处理其他非标准键
    for (const key of Object.keys(obj)) {
      if (!stepConfig.some(s => s.key === key)) {
        const inferred = inferStorylineStage(String(obj[key]), result.length)
        result.push({ 
          title: inferred.label, 
          content: String(obj[key]), 
          icon: inferred.icon, 
          stepNum: result.length + 1,
          pageHint: inferred.pageHint,
          description: inferred.description
        })
      }
    }
    
    if (result.length > 0) return result
  }
  
  // ========== 格式2: 数组格式 ==========
  if (Array.isArray(data)) {
    return data.map((item, i) => {
      const content = typeof item === 'string' ? item : JSON.stringify(item)
      const inferred = inferStorylineStage(content, i)
      return { 
        title: inferred.label, 
        content, 
        icon: inferred.icon, 
        stepNum: i + 1,
        pageHint: inferred.pageHint,
        description: inferred.description
      }
    })
  }
  
  // ========== 格式3: 字符串格式（包含编号列表）==========
  if (typeof data === 'string') {
    let text = data.trim()
    
    // 移除可能存在的前缀
    text = text.replace(/^(情绪曲线|故事线|大纲故事线)\s*[:：]?\s*/i, '')
    
    // 方法1: 按编号分割
    const splitByNumbers = (str: string) => {
      const items: { num: number; content: string }[] = []
      const parts = str.split(/(?=(?:^|\s)\d+\s*[.、)．:：])/g)
        .map(p => p.trim())
        .filter(p => p.length > 0)
      
      for (const part of parts) {
        const numMatch = part.match(/^(\d+)\s*[.、)．:：]\s*(.*)$/s)
        if (numMatch) {
          const num = parseInt(numMatch[1], 10)
          const content = numMatch[2].trim()
          if (content) {
            items.push({ num, content })
          }
        } else if (items.length === 0 && part.trim()) {
          items.push({ num: 0, content: part.trim() })
        }
      }
      return items
    }
    
    const numberedItems = splitByNumbers(text)
    
    if (numberedItems.length > 0 && numberedItems.some(item => item.num > 0)) {
      const validItems = numberedItems.filter(item => item.num > 0)
      if (validItems.length > 0) {
        return validItems.map((item, i) => {
          const inferred = inferStorylineStage(item.content, i)
          return {
            title: inferred.label,
            content: item.content,
            icon: inferred.icon,
            stepNum: item.num,
            pageHint: inferred.pageHint,
            description: inferred.description
          }
        })
      }
    }
    
    // 方法2: 按换行分割
    const lines = text.split(/\n+/).map(l => l.trim()).filter(l => l.length > 0)
    if (lines.length > 1) {
      return lines.map((line, i) => {
        const numMatch = line.match(/^(\d+)\s*[.、)．:：]\s*(.*)$/s)
        const stepNum = numMatch ? parseInt(numMatch[1], 10) : i + 1
        const cleaned = numMatch ? numMatch[2].trim() : line
        const content = cleaned || line
        const inferred = inferStorylineStage(content, i)
        return { 
          title: inferred.label, 
          content, 
          icon: inferred.icon, 
          stepNum,
          pageHint: inferred.pageHint,
          description: inferred.description
        }
      })
    }
    
    // 方法3: 按中文句号或分号分割
    const sentences = text.split(/[。；;]+/).map(s => s.trim()).filter(s => s.length > 0)
    if (sentences.length > 1) {
      return sentences.map((sentence, i) => {
        const numMatch = sentence.match(/^(\d+)\s*[.、)．:：]\s*(.*)$/s)
        const stepNum = numMatch ? parseInt(numMatch[1], 10) : i + 1
        const cleaned = numMatch ? numMatch[2].trim() : sentence
        const content = cleaned || sentence
        const inferred = inferStorylineStage(content, i)
        return { 
          title: inferred.label, 
          content, 
          icon: inferred.icon, 
          stepNum,
          pageHint: inferred.pageHint,
          description: inferred.description
        }
      })
    }
    
    // 单一内容
    if (text) {
      return [{ 
        title: '叙事主线', 
        content: text, 
        icon: '📖', 
        stepNum: 1,
        pageHint: '贯穿全文',
        description: '整体叙事脉络'
      }]
    }
  }
  
  return []
}

// ============================================================================
// 颜色配置
// ============================================================================

/**
 * 根据图标获取颜色配置
 * @param icon - 步骤图标
 * @param index - 步骤索引（兜底）
 * @returns 颜色配置
 */
export function getStorylineColorConfig(icon: string, index: number): ColorConfig {
  const configs: Record<string, ColorConfig> = {
    '📖': { gradient: 'from-indigo-500 to-blue-500', bgColor: 'bg-indigo-50', borderColor: 'border-indigo-200', textColor: 'text-indigo-700' },
    '🔍': { gradient: 'from-orange-500 to-amber-500', bgColor: 'bg-orange-50', borderColor: 'border-orange-200', textColor: 'text-orange-700' },
    '💡': { gradient: 'from-violet-500 to-purple-500', bgColor: 'bg-violet-50', borderColor: 'border-violet-200', textColor: 'text-violet-700' },
    '🚀': { gradient: 'from-emerald-500 to-green-500', bgColor: 'bg-emerald-50', borderColor: 'border-emerald-200', textColor: 'text-emerald-700' },
    '🎯': { gradient: 'from-blue-500 to-cyan-500', bgColor: 'bg-blue-50', borderColor: 'border-blue-200', textColor: 'text-blue-700' },
    '✨': { gradient: 'from-pink-500 to-rose-500', bgColor: 'bg-pink-50', borderColor: 'border-pink-200', textColor: 'text-pink-700' },
  }
  
  const fallbackConfigs: ColorConfig[] = [
    { gradient: 'from-indigo-500 to-blue-500', bgColor: 'bg-indigo-50', borderColor: 'border-indigo-200', textColor: 'text-indigo-700' },
    { gradient: 'from-orange-500 to-amber-500', bgColor: 'bg-orange-50', borderColor: 'border-orange-200', textColor: 'text-orange-700' },
    { gradient: 'from-violet-500 to-purple-500', bgColor: 'bg-violet-50', borderColor: 'border-violet-200', textColor: 'text-violet-700' },
    { gradient: 'from-emerald-500 to-green-500', bgColor: 'bg-emerald-50', borderColor: 'border-emerald-200', textColor: 'text-emerald-700' },
  ]
  
  return configs[icon] || fallbackConfigs[index % fallbackConfigs.length]
}

