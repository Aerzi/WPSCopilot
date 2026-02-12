/**
 * =============================================================================
 * PPT Copilot - 组件导出索引
 * =============================================================================
 * 
 * 设计理念: 以交付物（PPT 大纲）为中心
 * 
 * 📍 核心展示
 *    - FinalResult: 最终 PPT 大纲（主角）
 *    - AgentThinkingProcess: AI 思考过程（可折叠，辅助信息）
 * 
 * 📍 输入与控制
 *    - Sidebar: 侧边栏（输入、文件上传、进度）
 *    - FileUpload: 文件上传入口
 *    - EmptyState: 空状态引导
 * 
 * 📍 阶段内容（在思考面板展开时使用）
 *    - Phase1Content: 意图识别结果
 *    - Phase2Content: 故事线构思结果
 *    - Phase3Content: 大纲预览
 *    - PlanningContent: 规划详情
 * 
 * =============================================================================
 */

// 核心展示
export { FinalResult } from './FinalResult'
export { AgentThinkingProcess } from './AgentThinkingProcess'

// 输入与控制
export { Sidebar } from './Sidebar'
export { FileUpload } from './FileUpload'
export { FileAnalysisResult } from './FileAnalysisResult'
export { EmptyState } from './EmptyState'

// 阶段内容（详情展示）
export { Phase1Content } from './Phase1Content'
export { Phase2Content } from './Phase2Content'
export { Phase3Content } from './Phase3Content'
export { PlanningContent } from './PlanningContent'
export { PhaseCard } from './PhaseCard'
export { TextScroller } from './TextScroller'
