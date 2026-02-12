/**
 * =============================================================================
 * PPT Copilot - 组件导出索引
 * =============================================================================
 * 
 * 双模式架构:
 *   idle  → CenterInput (全屏居中输入)
 *   working → Sidebar (摘要+进度) + AgentThinkingProcess + FinalResult
 * 
 * =============================================================================
 */

// 落地页
export { CenterInput } from './CenterInput'

// 核心展示
export { FinalResult } from './FinalResult'
export { AgentThinkingProcess } from './AgentThinkingProcess'

// 生成模式面板
export { Sidebar } from './Sidebar'

// 文件上传
export { FileUpload } from './FileUpload'
export { FileAnalysisResult } from './FileAnalysisResult'

// 阶段详情（思考面板展开时）
export { Phase1Content } from './Phase1Content'
export { Phase2Content } from './Phase2Content'
export { Phase3Content } from './Phase3Content'
export { PlanningContent } from './PlanningContent'
export { PhaseCard } from './PhaseCard'
export { TextScroller } from './TextScroller'

// 不再使用 EmptyState（由 CenterInput 替代）
export { EmptyState } from './EmptyState'
