/**
 * =============================================================================
 * FileUpload 组件 - 文件附件上传
 * =============================================================================
 * 
 * 📍 对应 Agent: FileAnalystAgent (文件解析专家)
 * 📍 功能: 支持拖拽/点击上传文件作为参考资料
 * 📍 支持格式: PDF, Word, TXT, Markdown, PPT
 * 
 * 交互流程 (延迟解析模式):
 * 1. 用户拖拽或点击上传文件 → 文件作为附件显示（不解析）
 * 2. 用户输入主题/意图
 * 3. 点击"开始生成" → 此时才触发文件解析 + 大纲生成
 * 
 * 设计参考: WPS AI 等产品的文件附件交互模式
 * - 文件以紧凑卡片形式显示
 * - 可随时移除附件
 * - 解析状态在生成时显示
 * 
 * =============================================================================
 */

import React, { useCallback, useState, useRef } from 'react'
import { Upload, X, Loader2, FileText, AlertCircle, Paperclip } from 'lucide-react'
import type { UploadedFile } from '../types'

interface FileUploadProps {
  /** 已上传的文件列表 */
  files: UploadedFile[]
  /** 更新文件列表 */
  onFilesChange: (files: UploadedFile[]) => void
  /** 是否禁用 */
  disabled?: boolean
  /** 是否正在解析 */
  isAnalyzing?: boolean
  /** 紧凑模式 - 只显示附件按钮 */
  compact?: boolean
}

// 支持的文件类型
const ACCEPTED_TYPES = [
  'text/plain',
  'text/markdown',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]

const ACCEPTED_EXTENSIONS = ['.txt', '.md', '.pdf', '.doc', '.docx', '.ppt', '.pptx']

/**
 * 格式化文件大小
 */
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * 读取文件内容
 * - 文本文件: readAsText
 * - 二进制文件 (PDF/Doc/PPT): readAsDataURL (Base64)
 */
async function readFileContent(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    
    // 判断是否为纯文本文件
    const isText = file.type === 'text/plain' || 
                   file.type === 'text/markdown' || 
                   file.name.endsWith('.txt') || 
                   file.name.endsWith('.md')

    reader.onload = (e) => {
        let content = e.target?.result as string;
        // 如果是 base64，去掉前缀
        if (!isText && content.includes('base64,')) {
            content = content.split('base64,')[1];
        }
        resolve(content)
    }
    reader.onerror = reject

    if (isText) {
      reader.readAsText(file)
    } else {
      reader.readAsDataURL(file)
    }
  })
}

/**
 * 获取文件图标颜色
 */
function getFileIconColor(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase()
  switch (ext) {
    case 'pdf': return 'text-red-500'
    case 'doc':
    case 'docx': return 'text-blue-500'
    case 'ppt':
    case 'pptx': return 'text-orange-500'
    case 'md': return 'text-purple-500'
    default: return 'text-gray-500'
  }
}

export function FileUpload({ files, onFilesChange, disabled, isAnalyzing, compact }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // 处理文件选择 - 只读取内容，不触发解析
  const handleFiles = useCallback(async (fileList: FileList) => {
    const newFiles: UploadedFile[] = []

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i]
      
      // 检查文件类型
      const isValidType = ACCEPTED_TYPES.includes(file.type) ||
        ACCEPTED_EXTENSIONS.some(ext => file.name.toLowerCase().endsWith(ext))
      
      if (!isValidType) {
        continue
      }

      // 检查是否已存在同名文件
      if (files.some(f => f.name === file.name)) {
        continue
      }

      // 创建上传文件对象
      const uploadedFile: UploadedFile = {
        name: file.name,
        size: file.size,
        type: file.type,
        status: 'uploading',
      }
      newFiles.push(uploadedFile)

      // 读取文件内容（仅读取，不解析）
      try {
        const content = await readFileContent(file)
        uploadedFile.content = content
        uploadedFile.status = 'ready' // ready 表示已读取，等待解析
      } catch {
        uploadedFile.status = 'error'
        uploadedFile.error = '文件读取失败'
      }
    }

    if (newFiles.length > 0) {
      // 只保留一个文件（单文件模式）
      onFilesChange(newFiles.slice(0, 1))
    }
  }, [files, onFilesChange])

  // 拖拽处理
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!disabled) setIsDragging(true)
  }, [disabled])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    if (!disabled && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files)
    }
  }, [disabled, handleFiles])

  // 点击上传
  const handleClick = () => {
    if (!disabled) inputRef.current?.click()
  }

  // 删除文件
  const removeFile = (e: React.MouseEvent, index: number) => {
    e.stopPropagation()
    const updated = files.filter((_, i) => i !== index)
    onFilesChange(updated)
  }

  // 紧凑模式 - 只显示添加附件按钮
  if (compact && files.length === 0) {
    return (
      <>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_EXTENSIONS.join(',')}
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
          className="hidden"
          disabled={disabled}
        />
        <button
          onClick={handleClick}
          disabled={disabled}
          className="p-2 text-[var(--color-text-3)] hover:text-[var(--color-primary)] hover:bg-[var(--color-primary)]/5 rounded-lg transition-colors disabled:opacity-50"
          title="添加参考文件"
        >
          <Paperclip className="w-5 h-5" />
        </button>
      </>
    )
  }

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_EXTENSIONS.join(',')}
        onChange={(e) => e.target.files && handleFiles(e.target.files)}
        className="hidden"
        disabled={disabled}
      />

      {/* 已上传文件列表 - 紧凑卡片样式 */}
      {files.length > 0 ? (
        <div className="space-y-2">
          {files.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              className={`
                flex items-center gap-2.5 px-3 py-2.5 rounded-xl border
                ${file.status === 'error' ? 'border-red-200 bg-red-50' :
                  isAnalyzing ? 'border-[var(--color-primary)]/30 bg-[var(--color-primary)]/5' :
                  'border-[var(--color-border)] bg-[var(--color-bg-2)]'}
                transition-all
              `}
            >
              {/* 文件图标 */}
              <div className="w-9 h-9 rounded-lg bg-white border border-[var(--color-border)] flex items-center justify-center flex-shrink-0 shadow-sm">
                {isAnalyzing ? (
                  <Loader2 className="w-4 h-4 text-[var(--color-primary)] animate-spin" />
                ) : file.status === 'error' ? (
                  <AlertCircle className="w-4 h-4 text-red-500" />
                ) : (
                  <FileText className={`w-4 h-4 ${getFileIconColor(file.name)}`} />
                )}
              </div>

              {/* 文件信息 */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[var(--color-text)] truncate">
                  {file.name}
                </p>
                <p className="text-[11px] text-[var(--color-text-3)]">
                  {isAnalyzing ? '正在分析文件内容...' :
                   file.status === 'error' ? file.error :
                   formatFileSize(file.size)}
                </p>
              </div>

              {/* 移除按钮 */}
              {!isAnalyzing && (
                <button
                  onClick={(e) => removeFile(e, index)}
                  className="p-1.5 text-[var(--color-text-3)] hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  title="移除文件"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        /* 上传区域 */
        <div
          onClick={handleClick}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`
            relative border-2 border-dashed rounded-xl p-4 text-center cursor-pointer
            transition-all duration-200
            ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)]/5'}
            ${isDragging ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 scale-[1.02]' : 'border-[var(--color-border)]'}
          `}
        >
          <div className="flex flex-col items-center gap-2">
            <div className={`
              w-10 h-10 rounded-xl flex items-center justify-center
              ${isDragging ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-bg-2)] text-[var(--color-text-3)]'}
              transition-colors
            `}>
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--color-text)]">
                {isDragging ? '释放以上传' : '上传参考文件'}
              </p>
              <p className="text-[10px] text-[var(--color-text-3)] mt-0.5">
                支持 PDF、Word、PPT、TXT、Markdown
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
