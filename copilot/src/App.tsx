/**
 * =============================================================================
 * PPT Copilot - 主应用入口
 * =============================================================================
 * 
 * 📍 Agent 多智能体协作流程控制器 — 意图驱动的动态规划架构
 * 
 * 本文件负责:
 * 1. 管理 FileAnalystAgent 文件解析流程
 * 2. 管理 Agent 意图驱动的动态执行状态
 * 3. 处理 SSE 流式响应
 * 4. 协调各阶段组件的渲染
 * 
 * Agent 协作架构 (意图驱动模式):
 * ┌─────────────────────────────────────────────────────────────────────────┐
 * │ 用户点击"开始生成"                                                      │
 * │   ↓                                                                     │
 * │ [如果有文件] FileAnalystAgent: 文件解析专家                             │
 * │   └─→ 生成 Context Packet (核心洞察、关键数据、故事线建议)              │
 * │         ↓                                                               │
 * │ Phase 0: 意图识别 (identify_intent) — 永远最先执行                      │
 * │   └─→ 分析用户需求，判定输入场景 (A/B/C)                               │
 * │         ↓                                                               │
 * │ Phase 1: 任务规划 (PlanningAgent) — 基于意图结果动态决策                │
 * │   └─→ 制定执行路径 (可跳过某些阶段)                                    │
 * │         ↓                                                               │
 * │ Phase 2: 故事线构思 (design_storyline) — 按计划执行                     │
 * │   ↓                                                                     │
 * │ Phase 3: 大纲生成 (generate_outline) — 按计划执行                       │
 * │   ↓                                                                     │
 * │ Final: 完整大纲输出                                                     │
 * └─────────────────────────────────────────────────────────────────────────┘
 * 
 * =============================================================================
 */

import { useState, useRef, useEffect, useCallback } from 'react'
import { ScanSearch, Route, FileText, Brain, Loader2 } from 'lucide-react'
import type { PhaseEvent, PhaseState, PhaseConfig, UploadedFile, FileAnalysisResult as FileAnalysisResultType } from './types'
import {
  Sidebar,
  EmptyState,
  PhaseCard,
  Phase1Content,
  Phase2Content,
  Phase3Content,
  PlanningContent,
  FinalResult,
} from './components'

// ============================================================================
// Agent 阶段配置
// ============================================================================

/**
 * Agent 阶段配置 — 与后端 AgentOrchestrator 的 phase 编号一一对应
 * Phase 0: 意图识别 (identify_intent) — 永远最先执行
 * Phase 1: 任务规划 (PlanningAgent) — 基于意图结果动态决策
 * Phase 2: 故事线构思 (design_storyline) — 按计划执行
 * Phase 3: 大纲生成 (generate_outline) — 按计划执行
 */
const PHASE_CONFIG: PhaseConfig[] = [
  { id: 0, name: '意图识别', Icon: ScanSearch },   // identify_intent — 永远最先
  { id: 1, name: '任务规划', Icon: Brain },         // PlanningAgent — 基于意图动态决策
  { id: 2, name: '故事线构思', Icon: Route },       // design_storyline
  { id: 3, name: '大纲生成', Icon: FileText },      // generate_outline
]

// ============================================================================
// 主应用组件
// ============================================================================

/**
 * PPT Copilot 主应用
 * 
 * 状态管理:
 * - topic: 用户输入的主题
 * - loading: 是否正在生成
 * - phases: 各阶段执行状态
 * - currentPhase: 当前执行阶段
 * - finalOutline: 最终生成的大纲
 * - files: 已上传的文件列表 (附件模式，不立即解析)
 * - isAnalyzingFile: 是否正在解析文件 (在 generate 中触发)
 */
export default function App() {
  // ========== 状态定义 ==========
  const [topic, setTopic] = useState('')
  const [loading, setLoading] = useState(false)
  const [phases, setPhases] = useState<Record<number, PhaseState>>({
    0: { status: 'pending', data: null },
    1: { status: 'pending', data: null },
    2: { status: 'pending', data: null },
    3: { status: 'pending', data: null },
  })
  const [currentPhase, setCurrentPhase] = useState(-1) // -1 表示未开始
  const [finalOutline, setFinalOutline] = useState<Record<string, unknown> | null>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  
  // ========== FileAnalystAgent 相关状态 ==========
  const [files, setFiles] = useState<UploadedFile[]>([])
  const [isAnalyzingFile, setIsAnalyzingFile] = useState(false)

  // ========== 侧边栏拖拽调整宽度 ==========
  const [sidebarWidth, setSidebarWidth] = useState(360)
  const isResizing = useRef(false)
  const MIN_SIDEBAR_WIDTH = 280
  const MAX_SIDEBAR_WIDTH = 600

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    isResizing.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }, [])

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing.current) return
      const newWidth = Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, e.clientX))
      setSidebarWidth(newWidth)
    }
    const handleMouseUp = () => {
      if (isResizing.current) {
        isResizing.current = false
        document.body.style.cursor = ''
        document.body.style.userSelect = ''
      }
    }
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [])

  // ========== 自动滚动到底部 ==========
  useEffect(() => {
    contentRef.current?.scrollTo({ 
      top: contentRef.current.scrollHeight, 
      behavior: 'smooth' 
    })
  }, [phases, currentPhase])

  // ========== 重置状态 ==========
  const resetState = () => {
    setPhases({
      0: { status: 'pending', data: null },
      1: { status: 'pending', data: null },
      2: { status: 'pending', data: null },
      3: { status: 'pending', data: null },
    })
    setCurrentPhase(0)
    setFinalOutline(null)
  }

  // ========== FileAnalystAgent: 文件解析 ==========
  /**
   * 调用 FileAnalystAgent 解析上传的文件
   * 生成 Context Packet 供主大纲 Agent 使用
   * 
   * @returns 解析结果，如果失败返回 null
   */
  const analyzeFile = async (file: UploadedFile): Promise<FileAnalysisResultType | null> => {
    if (!file.content) return null
    
    setIsAnalyzingFile(true)
    
    try {
      const res = await fetch('/api/analyze-file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file_content: file.content,
          file_name: file.name,
          user_intent: topic || '生成 PPT 大纲',
        }),
      })
      
      const result = await res.json() as FileAnalysisResultType
      
      // 更新文件状态
      setFiles(prev => prev.map(f => 
        f.name === file.name ? { ...f, status: 'ready' as const, analysisResult: result } : f
      ))
      
      return result
    } catch (e) {
      console.error('File analysis error:', e)
      setFiles(prev => prev.map(f => 
        f.name === file.name ? { ...f, status: 'error' as const, error: '解析失败' } : f
      ))
      return null
    } finally {
      setIsAnalyzingFile(false)
    }
  }

  // ========== 调用 Agent API ==========
  /**
   * 发起生成请求
   * 
   * 流程:
   * 1. 如果有文件附件，先调用 FileAnalystAgent 解析
   * 2. 将解析结果作为 context 传递给主 Agent
   * 3. 通过 SSE 接收 Agent 三阶段的实时进度
   */
  const generate = async () => {
    if ((!topic.trim() && files.length === 0) || loading) return
    setLoading(true)
    resetState()

    try {
      // Step 1: 如果有文件，先解析文件
      let fileContext: FileAnalysisResultType | null = null
      if (files.length > 0 && files[0].content) {
        fileContext = await analyzeFile(files[0])
      }

      // Step 2: 构建请求体，包含文件解析上下文
      const requestBody: Record<string, unknown> = { topic }
      
      if (fileContext?.success) {
        requestBody.file_context = fileContext
      }
      
      // Step 3: 调用主大纲生成 API
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      })
      
      const reader = res.body?.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      if (!reader) throw new Error('Response body is null')

      // 读取 SSE 流
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        // 保留最后一个可能不完整的行
        buffer = lines.pop() || ''

        // 解析 SSE 事件
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const jsonStr = line.slice(6)
              if (!jsonStr.trim()) continue
              const ev = JSON.parse(jsonStr) as PhaseEvent
              handlePhaseEvent(ev)
            } catch (e) { 
              console.warn('SSE parse error:', e, line)
            }
          }
        }
      }
    } catch (e) {
      console.error('Generate error:', e)
    } finally {
      setLoading(false)
    }
  }

  // ========== 处理 Agent 阶段事件 ==========
  /**
   * 处理来自 Agent 的阶段事件
   * 
   * 事件类型:
   * - phase_start: 阶段开始
   * - phase_complete: 阶段完成
   * - done: 全部完成
   * - error: 出错
   */
  const handlePhaseEvent = (ev: PhaseEvent) => {
    switch (ev.type) {
      case 'phase_start':
        setCurrentPhase(ev.phase)
        setPhases(prev => ({ 
          ...prev, 
          [ev.phase]: { status: 'running', data: ev.data } // 保留初始 data (如 description)
        }))
        break
        
      case 'phase_complete':
        setPhases(prev => ({ 
          ...prev, 
          [ev.phase]: { status: 'complete', data: ev.data } 
        }))
        break
        
      case 'done':
        if (ev.data && ev.data.outline) {
          setFinalOutline(ev.data.outline as Record<string, unknown>)
        }
        setCurrentPhase(-1) // 完成所有阶段
        break
        
      case 'error':
        setPhases(prev => ({ 
          ...prev, 
          [ev.phase]: { status: 'error', data: ev.data } 
        }))
        break
    }
  }

  // ========== 判断是否已开始 ==========
  const hasStarted = Object.values(phases).some(p => p.status !== 'pending')

  // ========== 渲染 ==========
  return (
    <div className="h-screen flex bg-[var(--color-bg)]">
      {/* ========== 侧边栏（可拖拽宽度） ========== */}
      <div style={{ width: sidebarWidth, minWidth: MIN_SIDEBAR_WIDTH, maxWidth: MAX_SIDEBAR_WIDTH }} className="flex-shrink-0">
        <Sidebar
          topic={topic}
          onTopicChange={setTopic}
          onGenerate={generate}
          loading={loading}
          phases={phases}
          currentPhase={currentPhase}
          phaseConfig={PHASE_CONFIG}
          files={files}
          onFilesChange={setFiles}
          isAnalyzingFile={isAnalyzingFile}
        />
      </div>

      {/* ========== 拖拽手柄 ========== */}
      <div
        onMouseDown={handleMouseDown}
        className="w-1 flex-shrink-0 cursor-col-resize hover:bg-[var(--color-primary)]/30 active:bg-[var(--color-primary)]/50 transition-colors relative group"
      >
        <div className="absolute inset-y-0 -left-1 -right-1 group-hover:bg-[var(--color-primary)]/10" />
      </div>

      {/* ========== 主内容区域 ========== */}
      <main ref={contentRef} className="flex-1 flex flex-col overflow-auto bg-[var(--color-bg-2)] min-w-0">
        {!hasStarted ? (
          // 空状态 - 引导用户开始
          <EmptyState phaseConfig={PHASE_CONFIG} />
        ) : (
          // 阶段结果展示
          <div className="p-6 space-y-4 max-w-3xl mx-auto w-full pb-20">
            {/* Phase 0: 意图识别 — 永远最先展示 */}
            {phases[0].status !== 'pending' && (
              <PhaseCard 
                phase={0} 
                config={PHASE_CONFIG[0]} 
                state={phases[0]} 
                isActive={currentPhase === 0}
              >
                {phases[0].status === 'running' ? (
                   <div className="text-sm text-[var(--color-text-3)] animate-pulse flex items-center gap-2 p-2">
                     <Loader2 className="w-4 h-4 animate-spin" />
                     正在分析用户需求，识别输入场景...
                   </div>
                ) : (
                   phases[0].data && <Phase1Content data={phases[0].data} />
                )}
              </PhaseCard>
            )}

            {/* Phase 1: 任务规划 — 基于意图结果动态决策 */}
            {phases[1].status !== 'pending' && (
              <PhaseCard 
                phase={1} 
                config={PHASE_CONFIG[1]} 
                state={phases[1]} 
                isActive={currentPhase === 1}
              >
                {phases[1].status === 'running' ? (
                   <div className="text-sm text-[var(--color-text-3)] animate-pulse flex items-center gap-2 p-2">
                     <Loader2 className="w-4 h-4 animate-spin" />
                     基于意图分析，制定执行策略...
                   </div>
                ) : (
                   phases[1].data && <PlanningContent data={phases[1].data} />
                )}
              </PhaseCard>
            )}
            
            {/* Phase 2: 故事线构思 */}
            {phases[2].status !== 'pending' && (
              <PhaseCard 
                phase={2} 
                config={PHASE_CONFIG[2]} 
                state={phases[2]} 
                isActive={currentPhase === 2}
              >
                {phases[2].data && <Phase2Content data={phases[2].data} />}
              </PhaseCard>
            )}
            
            {/* Phase 3: 大纲生成 */}
            {phases[3].status !== 'pending' && (
              <PhaseCard 
                phase={3} 
                config={PHASE_CONFIG[3]} 
                state={phases[3]} 
                isActive={currentPhase === 3}
              >
                {phases[3].data && <Phase3Content data={phases[3].data} />}
              </PhaseCard>
            )}
            
            {/* 最终结果 */}
            {finalOutline && <FinalResult outline={finalOutline} />}
          </div>
        )}
      </main>
    </div>
  )
}
