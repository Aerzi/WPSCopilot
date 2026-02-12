/**
 * =============================================================================
 * Sidebar - 侧边栏组件
 * =============================================================================
 * 
 * 📍 用途: Agent 输入控制和流程状态展示
 * 
 * 功能说明:
 * - Logo 和品牌展示
 * - 主题输入文本框
 * - 文件上传入口 (附件模式，不立即解析)
 * - Agent SOP 三阶段执行状态追踪
 * - 生成按钮和加载状态
 * 
 * 延迟解析模式:
 * - 文件上传后仅作为附件显示
 * - 点击"开始生成"时才触发 FileAnalystAgent 解析
 * - 解析完成后继续执行主大纲 Agent
 * 
 * =============================================================================
 */

import { useState } from 'react'
import { Sparkles, Check, Loader2, ChevronDown, ChevronUp, Paperclip } from 'lucide-react'
import { TextScroller } from './TextScroller'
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
  // 文件上传区域折叠状态
  const [fileUploadExpanded, setFileUploadExpanded] = useState(true)

  // 判断是否有文件附件
  const hasFile = files.length > 0

  return (
    <aside className="flex flex-col border-r border-[var(--color-border)] bg-[var(--color-bg)]">
      {/* ========== Logo ========== */}
      <div className="px-5 py-4 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--color-pink)] to-[var(--color-purple)] flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-sm font-semibold text-[var(--color-text)]">PPT Copilot</div>
            <div className="text-[10px] text-[var(--color-text-3)]">AI 大纲生成</div>
          </div>
        </div>
      </div>

      {/* ========== 输入区域 ========== */}
      <div className="flex-1 p-4 space-y-4 overflow-auto">
        {/* 主题输入 */}
        <div>
          <label className="text-xs font-medium text-[var(--color-text-2)] mb-1.5 block">
            主题内容
          </label>
          <textarea
            rows={4}
            className="w-full p-3 bg-[var(--color-bg-2)] border border-[var(--color-border)] rounded-xl text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-3)] focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10 resize-none transition-all"
            placeholder="输入主题、要点或完整大纲..."
            value={topic}
            onChange={e => onTopicChange(e.target.value)}
            disabled={loading}
          />
        </div>

        {/* ========== 文件上传区域 ========== */}
        <div>
          <button
            onClick={() => setFileUploadExpanded(!fileUploadExpanded)}
            className="flex items-center gap-2 w-full text-left mb-1.5"
          >
            <Paperclip className="w-3.5 h-3.5 text-[var(--color-primary)]" />
            <span className="text-xs font-medium text-[var(--color-text-2)]">
              参考文件
            </span>
            <span className="text-[10px] text-[var(--color-text-3)] ml-1">
              (可选)
            </span>
            {hasFile && (
              <span className="px-1.5 py-0.5 bg-[var(--color-primary)]/10 text-[var(--color-primary)] text-[10px] rounded-full font-medium">
                {files.length}
              </span>
            )}
            <span className="ml-auto">
              {fileUploadExpanded ? 
                <ChevronUp className="w-3.5 h-3.5 text-[var(--color-text-3)]" /> :
                <ChevronDown className="w-3.5 h-3.5 text-[var(--color-text-3)]" />
              }
            </span>
          </button>
          
          {fileUploadExpanded && (
            <FileUpload
              files={files}
              onFilesChange={onFilesChange}
              disabled={loading}
              isAnalyzing={isAnalyzingFile}
            />
          )}

          {/* 文件附件提示 */}
          {hasFile && !fileUploadExpanded && (
            <div className="text-[11px] text-[var(--color-text-3)] px-1">
              已添加: {files[0].name}
            </div>
          )}
        </div>

        {/* ========== 执行流程状态 ========== */}
        <div>
          <label className="text-xs font-medium text-[var(--color-text-2)] mb-1.5 block">
            执行流程
          </label>
          <div className="space-y-1.5">
            {/* 文件解析阶段 - 仅当有文件时显示 */}
            {hasFile && (
              <div
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all ${
                  isAnalyzingFile ? 'bg-[var(--color-primary)]/5' : 
                  phases[1].status !== 'pending' ? 'bg-[var(--color-success)]/5' : 
                  'bg-[var(--color-bg-2)]'
                }`}
              >
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-medium ${
                  phases[1].status !== 'pending' ? 'bg-[var(--color-success)] text-white' :
                  isAnalyzingFile ? 'bg-[var(--color-primary)] text-white' : 
                  'bg-[var(--color-border)] text-[var(--color-text-3)]'
                }`}>
                  {phases[1].status !== 'pending' ? <Check className="w-3 h-3" /> : 
                   isAnalyzingFile ? <Loader2 className="w-3 h-3 animate-spin" /> : '0'}
                </div>
                <span className={`text-xs ${
                  phases[1].status !== 'pending' ? 'text-[var(--color-success)]' :
                  isAnalyzingFile ? 'text-[var(--color-primary)] font-medium' : 
                  'text-[var(--color-text-3)]'
                }`}>
                  文件解析
                </span>
                {isAnalyzingFile && <Loader2 className="w-3 h-3 ml-auto text-[var(--color-primary)] animate-spin" />}
              </div>
            )}

            {phaseConfig.map((phase, idx) => {
              const state = phases[phase.id]
              const isActive = currentPhase === phase.id
              
              return (
                <div
                  key={phase.id}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all ${
                    state.status === 'complete' ? 'bg-[var(--color-success)]/5' :
                    isActive ? 'bg-[var(--color-primary)]/5' : 'bg-[var(--color-bg-2)]'
                  }`}
                >
                  {/* 状态指示器 */}
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-medium ${
                    state.status === 'complete' ? 'bg-[var(--color-success)] text-white' :
                    isActive ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-border)] text-[var(--color-text-3)]'
                  }`}>
                    {state.status === 'complete' ? <Check className="w-3 h-3" /> : hasFile ? idx + 2 : idx + 1}
                  </div>
                  
                  {/* 阶段名称 */}
                  <span className={`text-xs ${
                    state.status === 'complete' ? 'text-[var(--color-success)]' :
                    isActive ? 'text-[var(--color-primary)] font-medium' : 'text-[var(--color-text-3)]'
                  }`}>
                    {phase.name}
                  </span>
                  
                  {/* 加载动画 */}
                  {isActive && <Loader2 className="w-3 h-3 ml-auto text-[var(--color-primary)] animate-spin" />}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* ========== 生成按钮 ========== */}
      <div className="p-4 border-t border-[var(--color-border)]">
        <button
          onClick={onGenerate}
          disabled={!topic.trim() || loading}
          className="w-full py-3 ai-btn rounded-xl font-medium text-white text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {loading ? (
            <TextScroller 
              texts={hasFile ? ['解析文件...', '理解意图...', '构思故事线...', '生成大纲...'] : ['理解意图...', '构思故事线...', '生成大纲...', '优化内容...']} 
              interval={2500} 
            />
          ) : '开始生成'}
        </button>
      </div>
    </aside>
  )
}
