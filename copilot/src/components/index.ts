/**
 * =============================================================================
 * PPT Copilot - 组件导出索引
 * =============================================================================
 * 
 * 组件按照 Agent 协作流程组织:
 * 
 * 📍 FileAnalystAgent - 文件解析专家
 *    - FileUpload: 文件上传入口
 *    - FileAnalysisResult: 解析结果展示 (Context Packet)
 * 
 * 📍 Phase 1 - 意图识别与场景判定
 *    - Phase1Content: 场景识别结果展示
 * 
 * 📍 Phase 2 - 心路历程与故事线梳理
 *    - Phase2Content: 故事线构思结果展示
 * 
 * 📍 Phase 3 - 大纲生成
 *    - Phase3Content: 大纲生成预览
 *    - FinalResult: 最终完整大纲展示
 * 
 * 📍 通用组件
 *    - PhaseCard: 阶段卡片容器
 *    - EmptyState: 空状态引导
 *    - Sidebar: 侧边栏（输入、文件上传、状态）
 *    - TextScroller: 文字滚动动画
 * 
 * =============================================================================
 */

// FileAnalystAgent - 文件解析专家
export { FileUpload } from './FileUpload'
export { FileAnalysisResult } from './FileAnalysisResult'

// PlanningAgent - 任务规划
export { PlanningContent } from './PlanningContent'

// Phase 1 - 意图识别与场景判定
export { Phase1Content } from './Phase1Content'

// Phase 2 - 心路历程与故事线梳理
export { Phase2Content } from './Phase2Content'

// Phase 3 - 大纲生成
export { Phase3Content } from './Phase3Content'
export { FinalResult } from './FinalResult'

// 通用组件
export { PhaseCard } from './PhaseCard'
export { EmptyState } from './EmptyState'
export { Sidebar } from './Sidebar'
export { TextScroller } from './TextScroller'

