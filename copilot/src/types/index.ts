/**
 * =============================================================================
 * PPT Copilot - 类型定义
 * =============================================================================
 * 
 * 此文件定义了 Agent SOP 三阶段流程中使用的所有类型：
 * 
 * 📍 Phase 1 - 意图识别与场景判定 (Classification)
 *    - PhaseEvent: SSE 事件类型
 *    - PhaseState: 阶段状态
 *    - Phase1Data: 场景识别结果
 * 
 * 📍 Phase 2 - 心路历程与故事线梳理 (Storyline)
 *    - StorylineStep: 故事线步骤
 *    - Phase2Data: 故事线构思结果
 * 
 * 📍 Phase 3 - 大纲生成 (Outline Generation)
 *    - PageData: 单页数据
 *    - VisualSpec: 视觉规格
 *    - OutlineData: 完整大纲
 * 
 * =============================================================================
 */

// ============================================================================
// SSE 事件类型 - Agent 流式响应
// ============================================================================

/**
 * Agent 阶段事件类型
 * 用于 SSE 流式传输，实时更新前端 UI
 */
export interface PhaseEvent {
  type: 'phase_start' | 'phase_complete' | 'error' | 'done'
  phase: number
  phase_name: string
  data: Record<string, unknown>
}

/**
 * 阶段执行状态
 */
export interface PhaseState {
  status: 'pending' | 'running' | 'complete' | 'error'
  data: Record<string, unknown> | null
}

// ============================================================================
// Phase 1 - 意图识别与场景判定
// ============================================================================

/**
 * 场景类型枚举
 * 对应 Agent 的 SceneType
 */
export type SceneType = 'A' | 'B' | 'C'

/**
 * 阶段一输出数据
 * Agent 工具: phase1_classify
 */
export interface Phase1Data {
  /** 场景类型: A=模糊输入, B=碎片输入, C=成熟大纲 */
  scene: SceneType
  /** 场景名称 */
  scene_name: string
  /** 执行策略: 脑暴模式/结构化模式/尊重模式 */
  strategy: string
  /** 判定理由 */
  analysis: string
  /** 从输入中提取的关键元素 */
  key_elements: string[]
}

// ============================================================================
// Phase 2 - 心路历程与故事线梳理
// ============================================================================

/**
 * 故事线步骤
 * 对应 PPT 叙事结构的四个阶段
 */
export interface StorylineStep {
  /** 阶段标题: 开篇引入/背景铺垫/核心论述/收尾升华 */
  title: string
  /** 阶段内容描述 */
  content: string
  /** 阶段图标 */
  icon: string
  /** 步骤编号 */
  stepNum: number
  /** 建议页面范围 */
  pageHint: string
  /** 阶段作用描述 */
  description: string
}

/**
 * 故事线阶段配置
 * 用于智能匹配内容到对应阶段
 */
export interface StorylineStageConfig {
  keywords: string[]
  label: string
  icon: string
  pageHint: string
  description: string
}

/**
 * 阶段二输出数据
 * Agent 工具: phase2_storyline
 */
export interface Phase2Data {
  /** 是否跳过（场景C会跳过） */
  skipped?: boolean
  /** 跳过原因 */
  reason?: string
  /** 演讲者身份设定 */
  speaker_role?: string
  /** 核心冲突点 */
  core_hook?: string
  /** 受众心理分析 */
  audience_analysis?: {
    current_thoughts: string
    pain_points: string[]
    expectations: string
  }
  /** 情绪曲线设计（故事线） */
  emotion_curve?: Record<string, string> | string[] | string
}

// ============================================================================
// Phase 3 - 大纲生成
// ============================================================================

/**
 * 视觉元素类型
 */
export type VisualElementType = 'image' | 'table' | 'chart' | 'icon_list'

/**
 * 视觉元素
 */
export interface VisualElement {
  type: VisualElementType | string
  description?: string
  position?: string
  chart_type?: string
  data_source?: string
  rows?: number
  cols?: number
  count?: number
}

/**
 * 视觉规格
 * 定义单页 PPT 的布局和样式
 */
export interface VisualSpec {
  /** 布局类型 */
  layout_type: string
  /** 风格提示 */
  style_hint: string
  /** 视觉元素列表 */
  elements: VisualElement[]
}

/**
 * 页面内容
 */
export interface PageContent {
  /** 结论式标题 */
  title: string
  /** 关键要点 */
  key_points: string[]
  /** 演讲备注 */
  speaker_notes: string
}

/**
 * 单页数据（新格式）
 * 对应 Agent phase3_generate 输出
 */
export interface PageData {
  /** 页码索引 */
  page_index: number
  /** 故事线节点 */
  story_line_node: string
  /** 一句话概述 */
  one_line_summary: string
  /** 页面内容 */
  content: PageContent
  /** 视觉规格 */
  visual_spec: VisualSpec
}

/**
 * 旧格式页面数据（兼容）
 */
export interface LegacyPageData {
  page_num: number
  title: string
  key_points: string[]
  speaker_notes?: string
}

/**
 * 完整大纲数据
 * Agent 工具: phase3_generate 最终输出
 */
export interface OutlineData {
  /** PPT 总标题 */
  title: string
  /** 总页数 */
  total_pages: number
  /** 页面列表 */
  pages: (PageData | LegacyPageData)[]
  /** 原始文本大纲（兜底） */
  raw_outline?: string
}

// ============================================================================
// 解析后的页面数据（统一格式）
// ============================================================================

/**
 * 解析后的页面数据
 * 兼容新旧两种格式
 */
export interface ParsedPageData {
  pageIndex: number
  storyLineNode: string
  oneLineSummary: string
  title: string
  keyPoints: string[]
  speakerNotes: string
  visualSpec: VisualSpec | null
}

// ============================================================================
// UI 配置类型
// ============================================================================

/**
 * 阶段配置
 */
export interface PhaseConfig {
  id: number
  name: string
  Icon: React.ComponentType<{ className?: string }>
}

/**
 * 颜色配置
 */
export interface ColorConfig {
  gradient: string
  bgColor: string
  borderColor: string
  textColor: string
}

/**
 * 故事线节点颜色配置
 */
export interface StorylineNodeColors {
  bg: string
  text: string
  border: string
}

// ============================================================================
// 文件解析专家 Agent (File Analyst Agent)
// ============================================================================
// 
// 📍 对应后端 FileAnalystAgent
// 📍 工作流程: 用户上传文件 → 解析 Agent → 生成 Context Packet → 主大纲 Agent
//

/**
 * 核心洞察
 */
export interface CoreInsight {
  /** 洞察内容 */
  insight: string
  /** 来源/出处 */
  source: string
  /** 重要性 */
  importance: 'high' | 'medium' | 'low'
}

/**
 * 关键数据
 */
export interface KeyData {
  /** 数据描述 */
  data: string
  /** 具体数值 */
  value: string
  /** 数据背景 */
  context: string
}

/**
 * 视觉钩子建议
 */
export interface VisualHook {
  /** 类型: chart/table/image */
  type: 'chart' | 'table' | 'image' | string
  /** 描述 */
  description: string
  /** 建议放置页面 */
  suggested_page: string
}

/**
 * 故事线建议
 */
export interface StorySuggestion {
  /** 建议的叙事角度 */
  angle: string
  /** 推荐的开场切入点 */
  hook: string
  /** 建议的故事流程 */
  flow: string
}

/**
 * 意图对齐结果
 */
export interface IntentAlignment {
  /** 相关度 */
  relevance: 'high' | 'medium' | 'low'
  /** 与用户意图匹配的主题 */
  matched_topics: string[]
  /** 文件缺失的内容 */
  gaps: string[]
}

/**
 * 文件分析结果 (Context Packet)
 * 文件解析专家 Agent 的输出
 */
export interface FileAnalysisResult {
  /** 是否成功 */
  success: boolean
  /** 文件名 */
  file_name: string
  /** 文件一句话概述 */
  file_summary: string
  /** 核心洞察列表 */
  core_insights: CoreInsight[]
  /** 关键数据列表 */
  key_data: KeyData[]
  /** 视觉钩子建议 */
  visual_hooks: VisualHook[]
  /** 故事线建议 */
  story_suggestion: StorySuggestion
  /** 意图对齐结果 */
  intent_alignment: IntentAlignment
  /** 警告信息 */
  warnings: string[]
  /** 原始响应（用于调试） */
  raw_response?: string
}

/**
 * 上传文件的状态
 */
export interface UploadedFile {
  /** 文件名 */
  name: string
  /** 文件大小 (bytes) */
  size: number
  /** 文件类型 */
  type: string
  /** 文件内容（文本） */
  content?: string
  /** 上传状态 */
  status: 'uploading' | 'parsing' | 'ready' | 'error'
  /** 解析结果 */
  analysisResult?: FileAnalysisResult
  /** 错误信息 */
  error?: string
}

