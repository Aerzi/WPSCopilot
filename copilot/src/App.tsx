/**
 * =============================================================================
 * PPT Copilot - 主应用入口
 * =============================================================================
 * 
 * 📍 双模式布局（参考豆包）
 * 
 * 初始状态 (idle):
 *   全屏居中输入框，无侧边栏
 * 
 * 生成状态 (working):
 *   侧边栏（已提交摘要 + 进度） + 主内容区（思考过程 + 大纲）
 * 
 * ┌─────────────────────────────────────────────────┐
 * │            [居中输入框]                           │  ← idle 模式
 * └─────────────────────────────────────────────────┘
 *                     ↓ 点击发送
 * ┌────────────┬────────────────────────────────────┐
 * │ [摘要]     │  [AI 思考]                          │  ← working 模式
 * │ [进度条]   │  [PPT 大纲 ← 主角]                  │
 * │ [再输入]   │                                     │
 * └────────────┴────────────────────────────────────┘
 * 
 * =============================================================================
 */

import { useState, useRef, useEffect, useCallback } from 'react'
import { ScanSearch, Route, FileText, Brain } from 'lucide-react'
import type { PhaseEvent, PhaseState, PhaseConfig, UploadedFile, FileAnalysisResult as FileAnalysisResultType } from './types'
import {
  CenterInput,
  Sidebar,
  AgentThinkingProcess,
  FinalResult,
} from './components'

// ============================================================================
// Agent 阶段配置（内部用）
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
  // ========== 布局模式 ==========
  const [mode, setMode] = useState<'idle' | 'working'>('idle')
  const [submittedTopic, setSubmittedTopic] = useState('')

  // ========== 输入状态 ==========
  const [topic, setTopic] = useState('')
  const [files, setFiles] = useState<UploadedFile[]>([])

  // ========== Agent 执行状态 ==========
  const [loading, setLoading] = useState(false)
  const [phases, setPhases] = useState<Record<number, PhaseState>>({
    0: { status: 'pending', data: null },
    1: { status: 'pending', data: null },
    2: { status: 'pending', data: null },
    3: { status: 'pending', data: null },
  })
  const [currentPhase, setCurrentPhase] = useState(-1)
  const [finalOutline, setFinalOutline] = useState<Record<string, unknown> | null>(null)
  const [isAnalyzingFile, setIsAnalyzingFile] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)

  // ========== 侧边栏拖拽 ==========
  const [sidebarWidth, setSidebarWidth] = useState(320)
  const isResizing = useRef(false)

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    isResizing.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }, [])

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!isResizing.current) return
      setSidebarWidth(Math.min(500, Math.max(260, e.clientX)))
    }
    const onUp = () => {
      if (isResizing.current) {
        isResizing.current = false
        document.body.style.cursor = ''
        document.body.style.userSelect = ''
      }
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
    return () => { document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp) }
  }, [])

  // ========== 自动滚动 ==========
  useEffect(() => {
    contentRef.current?.scrollTo({ top: contentRef.current.scrollHeight, behavior: 'smooth' })
  }, [phases, finalOutline])

  // ========== 重置 ==========
  const resetAll = () => {
    setMode('idle')
    setTopic('')
    setSubmittedTopic('')
    setFiles([])
    setPhases({
      0: { status: 'pending', data: null },
      1: { status: 'pending', data: null },
      2: { status: 'pending', data: null },
      3: { status: 'pending', data: null },
    })
    setCurrentPhase(-1)
    setFinalOutline(null)
  }

  const resetPhases = () => {
    setPhases({
      0: { status: 'pending', data: null },
      1: { status: 'pending', data: null },
      2: { status: 'pending', data: null },
      3: { status: 'pending', data: null },
    })
    setCurrentPhase(0)
    setFinalOutline(null)
  }

  // ========== FileAnalystAgent ==========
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

  // ========== 生成 ==========
  const generate = async () => {
    if ((!topic.trim() && files.length === 0) || loading) return

    // 切换到 working 模式
    setSubmittedTopic(topic)
    setMode('working')
    setLoading(true)
    resetPhases()

    try {
      // 文件解析
      let fileContext: FileAnalysisResultType | null = null
      if (files.length > 0 && files[0].content) {
        fileContext = await analyzeFile(files[0])
      }

      const requestBody: Record<string, unknown> = { topic }
      if (fileContext?.success) requestBody.file_context = fileContext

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
              handlePhaseEvent(JSON.parse(jsonStr) as PhaseEvent)
            } catch (e) { console.warn('SSE parse error:', e) }
          }
        }
      }
    } catch (e) {
      console.error('Generate error:', e)
    } finally {
      setLoading(false)
    }
  }

  // ========== SSE 事件处理 ==========
  const handlePhaseEvent = (ev: PhaseEvent) => {
    switch (ev.type) {
      case 'phase_start':
        setCurrentPhase(ev.phase)
        setPhases(prev => ({ ...prev, [ev.phase]: { status: 'running', data: ev.data } }))
        break
      case 'phase_complete':
        setPhases(prev => ({ ...prev, [ev.phase]: { status: 'complete', data: ev.data } }))
        break
      case 'done':
        if (ev.data?.outline) setFinalOutline(ev.data.outline as Record<string, unknown>)
        setCurrentPhase(-1)
        break
      case 'error':
        setPhases(prev => ({ ...prev, [ev.phase]: { status: 'error', data: ev.data } }))
        break
    }
  }

  const isComplete = finalOutline !== null

  // ========== 渲染 ==========

  // idle 模式: 全屏居中输入
  if (mode === 'idle') {
    return (
      <CenterInput
        topic={topic}
        onTopicChange={setTopic}
        onGenerate={generate}
        files={files}
        onFilesChange={setFiles}
      />
    )
  }

  // working 模式: 侧边栏 + 主内容区
  return (
    <div className="h-screen flex bg-[var(--color-bg)]">
      {/* ========== 侧边栏 ========== */}
      <div
        style={{ width: sidebarWidth, minWidth: 260, maxWidth: 500 }}
        className="flex-shrink-0"
      >
        <Sidebar
          submittedTopic={submittedTopic}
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
          onReset={resetAll}
        />
      </div>

      {/* ========== 拖拽手柄 ========== */}
      <div
        onMouseDown={handleMouseDown}
        className="w-1 flex-shrink-0 cursor-col-resize hover:bg-[var(--color-primary)]/30 active:bg-[var(--color-primary)]/50 transition-colors relative group"
      >
        <div className="absolute inset-y-0 -left-1 -right-1 group-hover:bg-[var(--color-primary)]/10" />
      </div>

      {/* ========== 主内容区 ========== */}
      <main ref={contentRef} className="flex-1 flex flex-col overflow-auto bg-[var(--color-bg-2)] min-w-0">
        <div className="p-6 space-y-4 max-w-3xl mx-auto w-full pb-20">
          {/* AI 思考过程（紧凑，完成后折叠） */}
          <AgentThinkingProcess
            phases={phases}
            currentPhase={currentPhase}
            isComplete={isComplete}
            loading={loading}
          />

          {/* 最终产物: PPT 大纲 */}
          {finalOutline && <FinalResult outline={finalOutline} />}
        </div>
      </main>
    </div>
  )
}
