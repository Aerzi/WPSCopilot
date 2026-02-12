/**
 * =============================================================================
 * Sidebar - 侧边栏组件 (融合输入模式)
 * =============================================================================
 * 
 * 📍 用途: Agent 输入控制和流程状态展示
 * 
 * 功能说明:
 * - Logo 和品牌展示
 * - 统一输入区域 (类似 Kimi/ChatGPT)
 *   - 支持拖拽上传/粘贴文件
 *   - 文本输入与附件预览一体化
 * - Agent SOP 三阶段执行状态追踪
 * 
 * 交互优化:
 * - 移除独立的文件上传区域，改为输入框内的附件按钮
 * - 输入框支持自适应高度
 * - 发送按钮集成在输入框右下角
 * 
 * =============================================================================
 */

import { useState, useRef, useEffect } from 'react'
import { Sparkles, Check, Loader2, Paperclip, Send, X } from 'lucide-react'
import { FileUpload } from './FileUpload'
import type { PhaseState, PhaseConfig, UploadedFile } from '../types'

interface SidebarProps {
  /** 主题输入值 */
  topic: string
  /** 主题变更回调 */
  onTopicChange: (value: string) => void
  /** 生成按钮点击回调 */
  onGenerate: () => void
  /** 是否正在加载 */
  loading: boolean
  /** 各阶段状态 */
  phases: Record<number, PhaseState>
  /** 当前执行阶段 */
  currentPhase: number
  /** 阶段配置 */
  phaseConfig: PhaseConfig[]
  /** 已上传的文件列表 */
  files: UploadedFile[]
  /** 更新文件列表 */
  onFilesChange: (files: UploadedFile[]) => void
  /** 是否正在解析文件 */
  isAnalyzingFile: boolean
}

/**
 * 侧边栏组件
 */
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
  
  // 自动调整输入框高度
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`
    }
  }, [topic])

  // 处理文件移除
  const removeFile = (index: number) => {
    const updated = files.filter((_, i) => i !== index)
    onFilesChange(updated)
  }

  // 判断是否有文件附件
  const hasFile = files.length > 0

  // 提交处理
  const handleSubmit = () => {
    if ((topic.trim() || hasFile) && !loading) {
      onGenerate()
    }
  }

  // 键盘快捷键 (Enter 发送, Shift+Enter 换行)
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <aside className="flex flex-col border-r border-[var(--color-border)] bg-[var(--color-bg)] h-full">
      {/* ========== Logo ========== */}
      <div className="px-5 py-4 border-b border-[var(--color-border)] flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--color-pink)] to-[var(--color-purple)] flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-sm font-semibold text-[var(--color-text)]">PPT Copilot</div>
            <div className="text-[10px] text-[var(--color-text-3)]">Goal-Driven Agent</div>
          </div>
        </div>
      </div>

      {/* ========== 滚动区域 (状态展示) ========== */}
      <div className="flex-1 p-4 overflow-auto min-h-0">
        {/* 执行流程状态 */}
        <div>
          <label className="text-xs font-medium text-[var(--color-text-2)] mb-2 block px-1">
            执行流程
          </label>
          <div className="space-y-2">
            {/* 文件解析阶段 (动态显示) */}
            {hasFile && (
              <div
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all border ${
                  isAnalyzingFile ? 'bg-[var(--color-primary)]/5 border-[var(--color-primary)]/20' : 
                  phases[1].status !== 'pending' ? 'bg-[var(--color-success)]/5 border-[var(--color-success)]/20' : 
                  'bg-[var(--color-bg-2)] border-transparent'
                }`}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-medium transition-colors ${
                  phases[1].status !== 'pending' ? 'bg-[var(--color-success)] text-white' :
                  isAnalyzingFile ? 'bg-[var(--color-primary)] text-white' : 
                  'bg-[var(--color-border)] text-[var(--color-text-3)]'
                }`}>
                  {phases[1].status !== 'pending' ? <Check className="w-3.5 h-3.5" /> : 
                   isAnalyzingFile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : '0'}
                </div>
                <span className={`text-xs font-medium ${
                  phases[1].status !== 'pending' ? 'text-[var(--color-success)]' :
                  isAnalyzingFile ? 'text-[var(--color-primary)]' : 
                  'text-[var(--color-text-3)]'
                }`}>
                  文件解析
                </span>
              </div>
            )}

            {phaseConfig.map((phase, idx) => {
              const state = phases[phase.id]
              const isActive = currentPhase === phase.id
              const isCompleted = state.status === 'complete'
              
              return (
                <div
                  key={phase.id}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all border ${
                    isCompleted ? 'bg-[var(--color-success)]/5 border-[var(--color-success)]/20' :
                    isActive ? 'bg-[var(--color-primary)]/5 border-[var(--color-primary)]/20' : 
                    'bg-[var(--color-bg-2)] border-transparent'
                  }`}
                >
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-medium transition-colors ${
                    isCompleted ? 'bg-[var(--color-success)] text-white' :
                    isActive ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-border)] text-[var(--color-text-3)]'
                  }`}>
                    {isCompleted ? <Check className="w-3.5 h-3.5" /> : hasFile ? idx + 1 : idx + 1}
                  </div>
                  
                  <span className={`text-xs font-medium ${
                    isCompleted ? 'text-[var(--color-success)]' :
                    isActive ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-3)]'
                  }`}>
                    {phase.name}
                  </span>
                  
                  {isActive && <Loader2 className="w-3.5 h-3.5 ml-auto text-[var(--color-primary)] animate-spin" />}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* ========== 底部输入区域 ========== */}
      <div className="p-4 bg-[var(--color-bg)] border-t border-[var(--color-border)] flex-shrink-0">
        <div className={`
          relative bg-[var(--color-bg-2)] border transition-all rounded-2xl
          ${loading ? 'opacity-60 cursor-not-allowed border-[var(--color-border)]' : 'border-[var(--color-border)] hover:border-[var(--color-text-3)] focus-within:border-[var(--color-primary)] focus-within:ring-1 focus-within:ring-[var(--color-primary)]'}
        `}>
          
          {/* 文件预览区域 */}
          {hasFile && (
            <div className="px-3 pt-3 pb-1 flex flex-wrap gap-2 max-h-[100px] overflow-y-auto custom-scrollbar">
              {files.map((file, i) => (
                <div key={i} className="flex items-center gap-2 bg-white border border-[var(--color-border)] px-2 py-1.5 rounded-lg max-w-full group">
                  <div className="w-6 h-6 rounded bg-[var(--color-bg-2)] flex items-center justify-center flex-shrink-0">
                    <Paperclip className="w-3.5 h-3.5 text-[var(--color-text-3)]" />
                  </div>
                  <span className="text-xs text-[var(--color-text)] truncate max-w-[120px]">{file.name}</span>
                  <button 
                    onClick={() => removeFile(i)}
                    className="p-0.5 hover:bg-red-50 rounded text-[var(--color-text-3)] hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* 输入框主体 */}
          <textarea
            ref={textareaRef}
            rows={1}
            className="w-full max-h-[200px] py-3 pl-3 pr-12 bg-transparent border-none outline-none resize-none text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-3)] custom-scrollbar"
            placeholder="输入主题，或上传文件..."
            value={topic}
            onChange={e => onTopicChange(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={loading}
          />

          {/* 底部工具栏 */}
          <div className="flex items-center justify-between px-2 pb-2">
            {/* 左侧：附件按钮 */}
            <div className="relative">
              {/* 隐藏的 FileUpload 组件（复用其逻辑，但在 UI 上隐藏，通过按钮触发） */}
              <div className="opacity-0 w-0 h-0 overflow-hidden absolute">
                <FileUpload 
                  files={files}
                  onFilesChange={onFilesChange}
                  disabled={loading}
                  compact={true} // 使用紧凑模式
                />
              </div>
              
              {/* 实际触发按钮 - 这里需要 hack 一下，让 FileUpload 的 compact 模式对外暴露 ref 或者我们直接用 label 包裹 input */}
              {/* 简化方案：直接在这里放一个按钮，点击触发 input click */}
              <FileUpload 
                  files={files}
                  onFilesChange={onFilesChange}
                  disabled={loading}
                  compact={true} 
              />
            </div>

            {/* 右侧：发送按钮 */}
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
        
        <div className="text-[10px] text-center text-[var(--color-text-3)] mt-2">
          AI 内容仅供参考，请核对重要信息
        </div>
      </div>
    </aside>
  )
}
