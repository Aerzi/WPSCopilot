/**
 * =============================================================================
 * Sidebar - 生成后的侧边面板
 * =============================================================================
 * 
 * 📍 设计参考: 豆包的生成后布局
 * 
 * 只在生成开始后出现，展示:
 * - 品牌 Logo
 * - 已提交的内容摘要（主题 + 附件）
 * - 轻量进度条
 * - 底部可重新输入
 * 
 * =============================================================================
 */

import { useRef, useEffect } from 'react'
import { Sparkles, Loader2, Paperclip, Send, X, Check, RotateCcw, FileText } from 'lucide-react'
import { FileUpload } from './FileUpload'
import type { PhaseState, PhaseConfig, UploadedFile } from '../types'

interface SidebarProps {
  /** 已提交的主题 */
  submittedTopic: string
  /** 当前输入 */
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
  /** 回到首页 */
  onReset: () => void
}

export function Sidebar({
  submittedTopic,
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
  onReset,
}: SidebarProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`
    }
  }, [topic])

  const hasFile = files.length > 0
  const handleSubmit = () => {
    if ((topic.trim() || hasFile) && !loading) onGenerate()
  }
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit() }
  }

  // 进度计算
  const completedCount = Object.values(phases).filter(p => p.status === 'complete').length
  const totalCount = Object.keys(phases).length
  const hasStarted = Object.values(phases).some(p => p.status !== 'pending')
  const allDone = completedCount === totalCount && hasStarted
  const currentPhaseName = currentPhase >= 0 ? phaseConfig.find(p => p.id === currentPhase)?.name : null

  return (
    <aside className="flex flex-col border-r border-[var(--color-border)] bg-[var(--color-bg)] h-full overflow-hidden animate-[fadeIn_0.3s_ease-out]">
      {/* ========== Logo + 新建 ========== */}
      <div className="px-4 py-3 border-b border-[var(--color-border)] flex-shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[var(--color-pink)] to-[var(--color-purple)] flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-sm font-semibold text-[var(--color-text)]">PPT Copilot</span>
        </div>
        <button
          onClick={onReset}
          className="p-1.5 text-[var(--color-text-3)] hover:text-[var(--color-primary)] hover:bg-[var(--color-primary)]/5 rounded-lg transition-colors"
          title="新建"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* ========== 已提交内容摘要 ========== */}
      <div className="flex-1 p-4 overflow-auto min-h-0 custom-scrollbar">
        {/* 提交的主题 */}
        {submittedTopic && (
          <div className="mb-4">
            <div className="text-[10px] font-medium text-[var(--color-text-3)] uppercase tracking-wider mb-1.5">主题</div>
            <p className="text-sm text-[var(--color-text)] leading-relaxed bg-[var(--color-bg-2)] rounded-lg px-3 py-2 border border-[var(--color-border-light)]">
              {submittedTopic}
            </p>
          </div>
        )}

        {/* 提交的文件 */}
        {hasFile && (
          <div className="mb-4">
            <div className="text-[10px] font-medium text-[var(--color-text-3)] uppercase tracking-wider mb-1.5">附件</div>
            {files.map((file, i) => (
              <div key={i} className="flex items-center gap-2 bg-[var(--color-bg-2)] rounded-lg px-3 py-2 border border-[var(--color-border-light)]">
                <FileText className="w-3.5 h-3.5 text-[var(--color-text-3)] flex-shrink-0" />
                <span className="text-xs text-[var(--color-text)] truncate">{file.name}</span>
              </div>
            ))}
          </div>
        )}

        {/* 进度 */}
        {hasStarted && (
          <div>
            <div className="text-[10px] font-medium text-[var(--color-text-3)] uppercase tracking-wider mb-1.5">进度</div>
            <div className="bg-[var(--color-bg-2)] rounded-lg px-3 py-2.5 border border-[var(--color-border-light)]">
              {/* 状态文字 */}
              <div className="flex items-center gap-2 mb-2">
                {loading ? (
                  <Loader2 className="w-3.5 h-3.5 text-[var(--color-primary)] animate-spin flex-shrink-0" />
                ) : allDone ? (
                  <Check className="w-3.5 h-3.5 text-[var(--color-success)] flex-shrink-0" />
                ) : null}
                <span className={`text-xs font-medium ${allDone ? 'text-[var(--color-success)]' : 'text-[var(--color-text-2)]'}`}>
                  {loading
                    ? (isAnalyzingFile ? '解析文件中...' : currentPhaseName || '处理中...')
                    : allDone ? '大纲已生成' : '等待中'}
                </span>
              </div>
              {/* 进度条 */}
              <div className="h-1 bg-[var(--color-border)] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ease-out ${
                    allDone ? 'bg-[var(--color-success)]' : 'bg-[var(--color-primary)]'
                  }`}
                  style={{ width: `${Math.max((completedCount / totalCount) * 100, loading ? 8 : 0)}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ========== 底部：可重新输入 ========== */}
      <div className="p-3 border-t border-[var(--color-border)] flex-shrink-0">
        <div className={`
          relative bg-[var(--color-bg-2)] border transition-all rounded-2xl
          ${loading ? 'opacity-50 cursor-not-allowed border-[var(--color-border)]' : 'border-[var(--color-border)] hover:border-[var(--color-text-3)] focus-within:border-[var(--color-primary)] focus-within:ring-1 focus-within:ring-[var(--color-primary)]'}
        `}>
          {/* 文件预览 (新一轮) */}
          {hasFile && !loading && (
            <div className="px-3 pt-2 pb-0.5 flex flex-wrap gap-1.5 max-h-[60px] overflow-y-auto custom-scrollbar">
              {files.map((file, i) => (
                <div key={i} className="flex items-center gap-1.5 bg-white border border-[var(--color-border)] px-2 py-0.5 rounded-md group text-[10px]">
                  <Paperclip className="w-2.5 h-2.5 text-[var(--color-text-3)]" />
                  <span className="text-[var(--color-text)] truncate max-w-[100px]">{file.name}</span>
                  <button
                    onClick={() => onFilesChange(files.filter((_, idx) => idx !== i))}
                    className="p-0.5 hover:bg-red-50 rounded text-[var(--color-text-3)] hover:text-red-500 opacity-0 group-hover:opacity-100"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <textarea
            ref={textareaRef}
            rows={1}
            className="w-full max-h-[100px] py-2 pl-3 pr-10 bg-transparent border-none outline-none resize-none text-xs text-[var(--color-text)] placeholder:text-[var(--color-text-3)] custom-scrollbar"
            placeholder="继续输入或修改主题..."
            value={topic}
            onChange={e => onTopicChange(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={loading}
          />

          <div className="flex items-center justify-between px-2 pb-1.5">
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
                p-1.5 rounded-lg transition-all flex items-center justify-center
                ${(!topic.trim() && !hasFile) || loading
                  ? 'bg-[var(--color-border)] text-[var(--color-text-3)] cursor-not-allowed'
                  : 'bg-[var(--color-primary)] text-white hover:opacity-90'}
              `}
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </aside>
  )
}
