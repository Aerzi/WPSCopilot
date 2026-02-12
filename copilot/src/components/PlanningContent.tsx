/**
 * PlanningContent 组件：展示 Planner 的思考过程
 */
import React from 'react';
import { Brain, ArrowRight, Lightbulb, CheckCircle2 } from 'lucide-react';

interface PlanningStep {
  step: number;
  skill: string;
  reason: string;
}

interface PlanningData {
  thought: string;
  plan: PlanningStep[];
  strategy_hint?: string;
}

export function PlanningContent({ data }: { data: Record<string, unknown> }) {
  const planData = data as unknown as PlanningData;
  const thought = planData.thought || '';
  const steps = planData.plan || [];

  return (
    <div className="space-y-4">
      {/* 思考过程 */}
      <div className="p-3 bg-gradient-to-r from-violet-50 to-indigo-50 rounded-lg border border-violet-100">
        <div className="flex items-center gap-2 mb-2 text-violet-700">
          <Brain className="w-4 h-4" />
          <span className="text-xs font-semibold">AI 思考过程</span>
        </div>
        <p className="text-sm text-[var(--color-text)] leading-relaxed italic">
          "{thought}"
        </p>
      </div>

      {/* 执行计划 */}
      <div className="space-y-2">
        <div className="text-xs font-medium text-[var(--color-text-2)] mb-1">执行计划</div>
        {steps.map((step, i) => (
          <div key={i} className="flex items-start gap-3 p-2 bg-[var(--color-bg-2)] rounded-lg">
            <div className="flex-shrink-0 w-5 h-5 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] text-xs font-medium flex items-center justify-center mt-0.5">
              {step.step}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-xs font-medium text-[var(--color-text)]">
                  {step.skill === 'identify_intent' ? '意图识别' :
                   step.skill === 'design_storyline' ? '故事线构思' :
                   step.skill === 'generate_outline' ? '大纲生成' : step.skill}
                </span>
                <ArrowRight className="w-3 h-3 text-[var(--color-text-3)]" />
              </div>
              <p className="text-xs text-[var(--color-text-2)]">{step.reason}</p>
            </div>
            <CheckCircle2 className="w-4 h-4 text-[var(--color-success)] opacity-0 animate-[fadeIn_0.5s_ease-out_forwards]" style={{ animationDelay: `${i * 0.5}s` }} />
          </div>
        ))}
      </div>

      {/* 策略提示 */}
      {planData.strategy_hint && (
        <div className="flex items-start gap-2 p-2 bg-amber-50 rounded-lg border border-amber-100 text-amber-800 text-xs">
          <Lightbulb className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
          <span>策略建议: {planData.strategy_hint}</span>
        </div>
      )}
    </div>
  );
}

