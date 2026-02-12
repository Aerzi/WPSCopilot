/**
 * =============================================================================
 * Sidebar - 侧边栏组件 (产物导向设计)
 * =============================================================================
 * 
 * 📍 设计理念: 输入区域为核心，进度展示轻量化
 * 
 * 功能:
 * - Logo 和品牌
 * - 统一输入区域 (文本 + 文件)
 * - 轻量进度指示（不逐步展开，仅显示当前状态）
 * 
 * =============================================================================
 */

import { useRef, useEffect } from 'react'
import { Sparkles, Loader2, Paperclip, Send, X, Check } from 'lucide-react'
import { FileUpload } from './FileUpload'
import type { PhaseState, PhaseConfig, UploadedFile } from '../types'

interface SidebarProps {
  topic: string
  onTopicChange: (value: string) => void
  onGenerate: () => void
  loading: boolean
  phases: Record<number, PhaseState>
  currentPhase: number
  phaseConfig: PhaseConfig[]
  files: UploadedFile[]
  onFilesChange: (files: UploadedFile[]) => void
  isAnalyzingFile: boolean
}

export function Sidebar({
  topic,
  onTopicChange,
  onGenerate,
  loading,
  phases,
  currentPhase,
  phaseConfig,
  files,
  onFilesChange,
  isAnalyzingFile,
}: SidebarProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`
    }
  }, [topic])

  const removeFile = (index: number) => {
    onFilesChange(files.filter((_, i) => i !== index))
  }

  const hasFile = files.length > 0

  const handleSubmit = () => {
    if ((topic.trim() || hasFile) && !loading) {
      onGenerate()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  // 计算进度
  const completedCount = Object.values(phases).filter(p => p.status === 'complete').length
  const totalCount = Object.keys(phases).length
  const hasStarted = Object.values(phases).some(p => p.status !== 'pending')
  const allDone = completedCount === totalCount && hasStarted
  const currentPhaseName = currentPhase >= 0 ? phaseConfig.find(p => p.id === currentPhase)?.name : null

  return (
    <aside className="flex flex-col border-r border-[var(--color-border)] bg-[var(--color-bg)] h-full overflow-hidden">
      {/* ========== Logo ========== */}
      <div className="px-5 py-4 border-b border-[var(--color-border)] flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--color-pink)] to-[var(--color-purple)] flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-sm font-semibold text-[var(--color-text)]">PPT Copilot</div>
            <div className="text-[10px] text-[var(--color-text-3)]">智能大纲生成</div>
          </div>
        </div>
      </div>

      {/* ========== 中间区域 ========== */}
      <div className="flex-1 p-4 overflow-auto min-h-0 custom-scrollbar">
        {/* 轻量进度状态 — 只在生成时显示 */}
        {hasStarted && (
          <div className="mb-4">
            {/* 进度条 */}
            <div className="flex items-center gap-2 mb-2">
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 text-[var(--color-primary)] animate-spin flex-shrink-0" />
              ) : allDone ? (
                <Check className="w-3.5 h-3.5 text-[var(--color-success)] flex-shrink-0" />
              ) : null}
              <span className={`text-xs font-medium ${allDone ? 'text-[var(--color-success)]' : 'text-[var(--color-text-2)]'}`}>
                {loading 
                  ? (isAnalyzingFile ? '解析文件中...' : currentPhaseName ? `${currentPhaseName}...` : '处理中...') 
                  : allDone ? '大纲已生成' : '等待开始'}
              </span>
            </div>

            {/* 进度条背景 */}
            <div className="h-1 bg-[var(--color-border)] rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-500 ease-out ${
                  allDone ? 'bg-[var(--color-success)]' : 'bg-[var(--color-primary)]'
                }`}
                style={{ width: `${hasStarted ? Math.max((completedCount / totalCount) * 100, loading ? 10 : 0) : 0}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* ========== 底部输入区域 ========== */}
      <div className="p-3 bg-[var(--color-bg)] border-t border-[var(--color-border)] flex-shrink-0">
        <div className={`
          relative bg-[var(--color-bg-2)] border transition-all rounded-2xl
          ${loading ? 'opacity-60 cursor-not-allowed border-[var(--color-border)]' : 'border-[var(--color-border)] hover:border-[var(--color-text-3)] focus-within:border-[var(--color-primary)] focus-within:ring-1 focus-within:ring-[var(--color-primary)]'}
        `}>
          {/* 文件预览 */}
          {hasFile && (
            <div className="px-3 pt-2.5 pb-1 flex flex-wrap gap-1.5 max-h-[80px] overflow-y-auto custom-scrollbar">
              {files.map((file, i) => (
                <div key={i} className="flex items-center gap-1.5 bg-white border border-[var(--color-border)] px-2 py-1 rounded-lg max-w-full group">
                  <Paperclip className="w-3 h-3 text-[var(--color-text-3)] flex-shrink-0" />
                  <span className="text-[11px] text-[var(--color-text)] truncate max-w-[140px]">{file.name}</span>
                  <button 
                    onClick={() => removeFile(i)}
                    className="p-0.5 hover:bg-red-50 rounded text-[var(--color-text-3)] hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* 输入框 */}
          <textarea
            ref={textareaRef}
            rows={1}
            className="w-full max-h-[120px] py-2.5 pl-3 pr-10 bg-transparent border-none outline-none resize-none text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-3)] custom-scrollbar"
            placeholder="输入主题，或上传文件..."
            value={topic}
            onChange={e => onTopicChange(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={loading}
          />

          {/* 底部工具栏 */}
          <div className="flex items-center justify-between px-2 pb-2">
            <FileUpload 
              files={files}
              onFilesChange={onFilesChange}
              disabled={loading}
              compact={true} 
            />
            <button
              onClick={handleSubmit}
              disabled={(!topic.trim() && !hasFile) || loading}
              className={`
                p-2 rounded-xl transition-all flex items-center justify-center
                ${(!topic.trim() && !hasFile) || loading 
                  ? 'bg-[var(--color-border)] text-[var(--color-text-3)] cursor-not-allowed' 
                  : 'bg-[var(--color-primary)] text-white hover:opacity-90 shadow-sm'}
              `}
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </aside>
  )
}
