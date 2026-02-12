/**
 * =============================================================================
 * Phase2Content - 心路历程与故事线梳理结果展示
 * =============================================================================
 * 
 * 📍 对应 Agent 阶段: Phase 2 - 心路历程与故事线梳理 (Storyline)
 * 📍 Agent 工具: phase2_storyline
 * 
 * 功能说明:
 * - 展示演讲者身份设定和核心冲突
 * - 可视化大纲故事线的四个阶段
 * - 每个阶段显示对应的页面范围建议
 * 
 * 故事线四阶段:
 * 1. 开篇引入 (第 1-2 页) - 封面 & 问题抛出
 * 2. 背景铺垫 (第 3-5 页) - 现状分析 & 痛点共鸣
 * 3. 核心论述 (第 6-10 页) - 方案展示 & 价值论证
 * 4. 收尾升华 (最后 1-2 页) - 总结 & 行动号召
 * 
 * 特殊处理:
 * - 场景 C (成熟大纲) 会跳过此阶段，显示跳过原因
 * 
 * =============================================================================
 */

import { Users, Zap, Route, AlertCircle } from 'lucide-react'
import { parseStoryline, getStorylineColorConfig } from '../utils/storyline'

interface Phase2ContentProps {
  data: Record<string, unknown>
}

/**
 * 故事线构思结果展示组件
 * 
 * @param data - Agent phase2_storyline 返回的数据
 */
export function Phase2Content({ data }: Phase2ContentProps) {
  // ========== 场景 C 跳过处理 ==========
  if (data.skipped) {
    return (
      <div className="flex items-center gap-2 text-sm text-[var(--color-text-3)]">
        <AlertCircle className="w-4 h-4" />
        {data.reason as string}
      </div>
    )
  }

  // ========== 提取 Agent 返回数据 ==========
  const speakerRole = data.speaker_role as string
  const coreHook = data.core_hook as string
  // 注: 后端字段名为 emotion_curve，前端映射为故事线
  const storylineRaw = data.emotion_curve
  const parsedSteps = parseStoryline(storylineRaw)

  return (
    <div className="space-y-4">
      {/* ========== 演讲者身份 & 核心冲突 ========== */}
      <div className="grid grid-cols-2 gap-3">
        {/* 演讲者身份 */}
        <div className="p-3 bg-[var(--color-bg-2)] rounded-lg border border-[var(--color-border-light)]">
          <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-3)] mb-1.5">
            <Users className="w-3.5 h-3.5" /> 
            <span className="font-medium">演讲者身份</span>
          </div>
          <div className="text-sm text-[var(--color-text)] leading-relaxed">
            {speakerRole || '-'}
          </div>
        </div>
        
        {/* 核心冲突 */}
        <div className="p-3 bg-[var(--color-bg-2)] rounded-lg border border-[var(--color-border-light)]">
          <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-3)] mb-1.5">
            <Zap className="w-3.5 h-3.5" /> 
            <span className="font-medium">核心冲突</span>
          </div>
          <div className="text-sm text-[var(--color-text)] leading-relaxed">
            {coreHook || '-'}
          </div>
        </div>
      </div>

      {/* ========== 大纲故事线 ========== */}
      {parsedSteps.length > 0 && (
        <div className="bg-[var(--color-bg-2)] rounded-xl border border-[var(--color-border-light)] overflow-hidden">
          {/* 标题栏 */}
          <div className="flex items-center gap-2 px-4 py-3 bg-gradient-to-r from-[var(--color-primary)]/5 to-transparent border-b border-[var(--color-border-light)]">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-[var(--color-pink)] to-[var(--color-purple)] flex items-center justify-center">
              <Route className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="text-sm font-semibold text-[var(--color-text)]">大纲故事线</span>
            <span className="text-xs text-[var(--color-text-3)] ml-auto">整份 PPT 的叙事脉络</span>
          </div>
          
          {/* 故事线步骤列表 */}
          <div className="p-4">
            <div className="space-y-3">
              {parsedSteps.map((step, i) => {
                const config = getStorylineColorConfig(step.icon, i)
                return (
                  <div 
                    key={i} 
                    className={`${config.bgColor} ${config.borderColor} border rounded-xl overflow-hidden animate-[fadeIn_0.3s_ease-out]`}
                    style={{ animationDelay: `${i * 0.08}s`, animationFillMode: 'backwards' }}
                  >
                    {/* 步骤头部 - 包含页面范围 */}
                    <div className={`flex items-center gap-2.5 px-3 py-2 border-b ${config.borderColor} bg-white/50`}>
                      {/* 步骤编号 */}
                      <span className={`flex-shrink-0 w-7 h-7 rounded-full bg-gradient-to-br ${config.gradient} text-white text-sm font-bold flex items-center justify-center shadow-sm`}>
                        {step.stepNum}
                      </span>
                      {/* 图标 */}
                      <span className="text-lg leading-none">{step.icon}</span>
                      {/* 标题 */}
                      <span className={`text-sm font-semibold ${config.textColor}`}>{step.title}</span>
                      {/* 页面范围标签 */}
                      <span className={`ml-auto px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/80 ${config.textColor} border ${config.borderColor}`}>
                        {step.pageHint}
                      </span>
                    </div>
                    
                    {/* 步骤内容 */}
                    <div className="px-4 py-3">
                      {/* 阶段描述 */}
                      <div className="text-xs text-[var(--color-text-3)] mb-1.5">{step.description}</div>
                      {/* 具体内容 */}
                      <p className="text-sm text-[var(--color-text)] leading-relaxed">
                        {step.content}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========== 无法解析时的兜底显示 ========== */}
      {parsedSteps.length === 0 && storylineRaw !== undefined && storylineRaw !== null && (
        <div className="bg-[var(--color-bg-2)] rounded-xl border border-[var(--color-border-light)] overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 bg-gradient-to-r from-[var(--color-primary)]/5 to-transparent border-b border-[var(--color-border-light)]">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-[var(--color-pink)] to-[var(--color-purple)] flex items-center justify-center">
              <Route className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="text-sm font-semibold text-[var(--color-text)]">大纲故事线</span>
          </div>
          <div className="p-4">
            <div className="text-sm text-[var(--color-text)] leading-relaxed whitespace-pre-wrap">
              {typeof storylineRaw === 'string' 
                ? storylineRaw.replace(/^(情绪曲线|故事线|大纲故事线)\s*[:：]?\s*/i, '').trim()
                : JSON.stringify(storylineRaw, null, 2)}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

