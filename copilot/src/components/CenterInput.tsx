/**
 * =============================================================================
 * CenterInput - 居中输入组件（落地页）
 * =============================================================================
 * 
 * 📍 设计参考: 豆包 / Kimi / ChatGPT 的初始状态
 * 
 * 初始状态下没有侧边栏，输入框居中在屏幕中间。
 * 用户输入主题并点击发送后，整个界面过渡到 sidebar+content 布局。
 * 
 * =============================================================================
 */

import { useRef, useEffect, useCallback, useState } from 'react'
import { Sparkles, Send, Paperclip, X, Upload } from 'lucide-react'
import type { UploadedFile } from '../types'

interface CenterInputProps {
  topic: string
  onTopicChange: (value: string) => void
  onGenerate: () => void
  files: UploadedFile[]
  onFilesChange: (files: UploadedFile[]) => void
}

// 支持的文件类型
const ACCEPTED_EXTENSIONS = ['.txt', '.md', '.pdf', '.doc', '.docx', '.ppt', '.pptx']
const ACCEPTED_TYPES = [
  'text/plain', 'text/markdown', 'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]

async function readFileContent(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    const isText = file.type === 'text/plain' || file.type === 'text/markdown' ||
                   file.name.endsWith('.txt') || file.name.endsWith('.md')
    reader.onload = (e) => {
      let content = e.target?.result as string
      if (!isText && content.includes('base64,')) {
        content = content.split('base64,')[1]
      }
      resolve(content)
    }
    reader.onerror = reject
    if (isText) reader.readAsText(file)
    else reader.readAsDataURL(file)
  })
}

export function CenterInput({
  topic,
  onTopicChange,
  onGenerate,
  files,
  onFilesChange,
}: CenterInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)

  // 自适应高度
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`
    }
  }, [topic])

  // 自动聚焦
  useEffect(() => {
    textareaRef.current?.focus()
  }, [])

  const hasFile = files.length > 0
  const canSubmit = topic.trim() || hasFile

  const handleSubmit = () => {
    if (canSubmit) onGenerate()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  // 文件处理
  const handleFiles = useCallback(async (fileList: FileList) => {
    const newFiles: UploadedFile[] = []
    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i]
      const isValid = ACCEPTED_TYPES.includes(file.type) ||
        ACCEPTED_EXTENSIONS.some(ext => file.name.toLowerCase().endsWith(ext))
      if (!isValid || files.some(f => f.name === file.name)) continue

      const uploaded: UploadedFile = { name: file.name, size: file.size, type: file.type, status: 'uploading' }
      try {
        uploaded.content = await readFileContent(file)
        uploaded.status = 'ready'
      } catch {
        uploaded.status = 'error'
        uploaded.error = '文件读取失败'
      }
      newFiles.push(uploaded)
    }
    if (newFiles.length > 0) onFilesChange(newFiles.slice(0, 1))
  }, [files, onFilesChange])

  const removeFile = (index: number) => {
    onFilesChange(files.filter((_, i) => i !== index))
  }

  // 拖拽
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files.length > 0) handleFiles(e.dataTransfer.files)
  }, [handleFiles])

  return (
    <div
      className="h-screen flex flex-col items-center justify-center bg-[var(--color-bg)] px-4"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* 拖拽遮罩 */}
      {isDragging && (
        <div className="fixed inset-0 z-50 bg-[var(--color-primary)]/5 border-2 border-dashed border-[var(--color-primary)] flex items-center justify-center pointer-events-none">
          <div className="flex flex-col items-center gap-3 text-[var(--color-primary)]">
            <Upload className="w-10 h-10" />
            <span className="text-sm font-medium">释放文件以上传</span>
          </div>
        </div>
      )}

      {/* Logo */}
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--color-pink)] to-[var(--color-purple)] flex items-center justify-center shadow-lg">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[var(--color-text)]">PPT Copilot</h1>
          <p className="text-xs text-[var(--color-text-3)]">输入你的想法，AI 生成专业 PPT 大纲</p>
        </div>
      </div>

      {/* 输入区域 */}
      <div className="w-full max-w-2xl">
        <div className={`
          relative bg-white border rounded-2xl card-shadow transition-all
          border-[var(--color-border)] hover:border-[var(--color-text-3)]
          focus-within:border-[var(--color-primary)] focus-within:ring-2 focus-within:ring-[var(--color-primary)]/20
          focus-within:shadow-lg
        `}>
          {/* 文件预览 */}
          {hasFile && (
            <div className="px-4 pt-3 pb-1 flex flex-wrap gap-2">
              {files.map((file, i) => (
                <div key={i} className="flex items-center gap-2 bg-[var(--color-bg-2)] border border-[var(--color-border)] px-3 py-1.5 rounded-lg group">
                  <Paperclip className="w-3.5 h-3.5 text-[var(--color-text-3)]" />
                  <span className="text-xs text-[var(--color-text)] max-w-[200px] truncate">{file.name}</span>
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
            className="w-full max-h-[200px] py-4 pl-4 pr-14 bg-transparent border-none outline-none resize-none text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-3)] custom-scrollbar leading-relaxed"
            placeholder="描述你的 PPT 主题，例如：「2025 AI 行业趋势分析报告」或「帮我把这份研究笔记做成汇报 PPT」..."
            value={topic}
            onChange={e => onTopicChange(e.target.value)}
            onKeyDown={handleKeyDown}
          />

          {/* 底部工具栏 */}
          <div className="flex items-center justify-between px-3 pb-3">
            {/* 左: 附件 */}
            <div className="flex items-center gap-1">
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_EXTENSIONS.join(',')}
                onChange={e => e.target.files && handleFiles(e.target.files)}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="p-2 text-[var(--color-text-3)] hover:text-[var(--color-primary)] hover:bg-[var(--color-primary)]/5 rounded-lg transition-colors"
                title="上传参考文件 (PDF/Word/TXT/MD)"
              >
                <Paperclip className="w-5 h-5" />
              </button>
              <span className="text-[10px] text-[var(--color-text-3)]">
                支持 PDF / Word / TXT / MD
              </span>
            </div>

            {/* 右: 发送 */}
            <button
              onClick={handleSubmit}
              disabled={!canSubmit}
              className={`
                p-2.5 rounded-xl transition-all flex items-center justify-center
                ${!canSubmit
                  ? 'bg-[var(--color-border)] text-[var(--color-text-3)] cursor-not-allowed'
                  : 'ai-btn text-white hover:scale-105'}
              `}
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 底部提示 */}
        <div className="flex items-center justify-center gap-4 mt-6 text-xs text-[var(--color-text-3)]">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)]" />
            结论式标题
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-pink)]" />
            视觉布局建议
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-purple)]" />
            演讲备注
          </span>
        </div>
      </div>
    </div>
  )
}

