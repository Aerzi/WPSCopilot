/**
 * =============================================================================
 * PPT Copilot - 主应用入口
 * =============================================================================
 * 
 * 📍 设计理念：交付物为中心，过程为辅助
 * 
 * 本文件负责:
 * 1. 管理 Agent 执行状态
 * 2. 处理 SSE 流式响应
 * 3. 以"产物优先"的原则渲染界面
 * 
 * UI 结构:
 * ┌──────────────────────────────────────────────┐
 * │ [侧边栏: 输入 + 进度]  │ [主内容区]          │
 * │                        │                     │
 * │                        │ [AI 思考过程] ← 紧凑 │
 * │                        │                     │
 * │                        │ [PPT 大纲] ← 主角    │
 * │                        │                     │
 * └──────────────────────────────────────────────┘
 * 
 * =============================================================================
 */

import { useState, useRef, useEffect, useCallback } from 'react'
import { ScanSearch, Route, FileText, Brain } from 'lucide-react'
import type { PhaseEvent, PhaseState, PhaseConfig, UploadedFile, FileAnalysisResult as FileAnalysisResultType } from './types'
import {
  Sidebar,
  EmptyState,
  AgentThinkingProcess,
  FinalResult,
} from './components'

// ============================================================================
// Agent 阶段配置（内部用，不在 UI 中强调）
// ============================================================================

const PHASE_CONFIG: PhaseConfig[] = [
  { id: 0, name: '意图识别', Icon: ScanSearch },
  { id: 1, name: '任务规划', Icon: Brain },
  { id: 2, name: '故事线构思', Icon: Route },
  { id: 3, name: '大纲生成', Icon: FileText },
]

// ============================================================================
// 主应用组件
// ============================================================================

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
  const [currentPhase, setCurrentPhase] = useState(-1)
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

  // ========== 自动滚动 ==========
  useEffect(() => {
    contentRef.current?.scrollTo({ 
      top: contentRef.current.scrollHeight, 
      behavior: 'smooth' 
    })
  }, [phases, finalOutline])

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
  const generate = async () => {
    if ((!topic.trim() && files.length === 0) || loading) return
    setLoading(true)
    resetState()

    try {
      // 如果有文件，先解析
      let fileContext: FileAnalysisResultType | null = null
      if (files.length > 0 && files[0].content) {
        fileContext = await analyzeFile(files[0])
      }

      // 构建请求
      const requestBody: Record<string, unknown> = { topic }
      if (fileContext?.success) {
        requestBody.file_context = fileContext
      }
      
      // 调用生成 API
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      })
      
      const reader = res.body?.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      if (!reader) throw new Error('Response body is null')

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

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
  const handlePhaseEvent = (ev: PhaseEvent) => {
    switch (ev.type) {
      case 'phase_start':
        setCurrentPhase(ev.phase)
        setPhases(prev => ({ 
          ...prev, 
          [ev.phase]: { status: 'running', data: ev.data }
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
        setCurrentPhase(-1)
        break
        
      case 'error':
        setPhases(prev => ({ 
          ...prev, 
          [ev.phase]: { status: 'error', data: ev.data } 
        }))
        break
    }
  }

  // ========== 判断状态 ==========
  const hasStarted = Object.values(phases).some(p => p.status !== 'pending')
  const isComplete = finalOutline !== null

  // ========== 渲染 ==========
  return (
    <div className="h-screen flex bg-[var(--color-bg)]">
      {/* ========== 侧边栏 ========== */}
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
          <EmptyState />
        ) : (
          <div className="p-6 space-y-4 max-w-3xl mx-auto w-full pb-20">
            {/* ---- AI 思考过程：紧凑区块，完成后自动折叠 ---- */}
            <AgentThinkingProcess
              phases={phases}
              currentPhase={currentPhase}
              isComplete={isComplete}
              loading={loading}
            />

            {/* ---- 最终产物：PPT 大纲（主角） ---- */}
            {finalOutline && <FinalResult outline={finalOutline} />}
          </div>
        )}
      </main>
    </div>
  )
}
