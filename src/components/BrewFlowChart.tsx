import React, { useEffect, useRef, useState } from 'react';
import { Activity } from 'lucide-react';
import { useLanguage } from '../utils/i18n';

interface BrewFlowChartProps {
  stepElapsedSec: number;
  stepTotalSec: number;
  pourTargetSec: number;
  waterToAdd: number;
  isPouring: boolean;
  isWaiting: boolean;
  isRunning: boolean;
  stepIndex: number;
}

export const BrewFlowChart: React.FC<BrewFlowChartProps> = ({
  stepElapsedSec,
  stepTotalSec,
  pourTargetSec,
  waterToAdd,
  isPouring,
  isWaiting,
  isRunning,
  stepIndex,
}) => {
  const { language } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({ width: 340, height: 90 });

  const flowHistoryRef = useRef<{ time: number; actualRate: number; targetRate: number }[]>([]);
  const lastStepIndexRef = useRef<number>(stepIndex);

  const targetRate = isPouring && pourTargetSec > 0
    ? Number((waterToAdd / pourTargetSec).toFixed(1))
    : 0;

  const currentActualRate = isPouring
    ? Math.max(
        0,
        Number(
          (
            targetRate *
            (stepElapsedSec <= 1
              ? 0.55
              : stepElapsedSec >= pourTargetSec
              ? 0.2
              : 0.96 + Math.sin(stepElapsedSec * 1.8) * 0.12)
          ).toFixed(1)
        )
      )
    : 0;

  useEffect(() => {
    if (lastStepIndexRef.current !== stepIndex) {
      lastStepIndexRef.current = stepIndex;
      flowHistoryRef.current = [{ time: 0, actualRate: 0, targetRate }];
    }
  }, [stepIndex, targetRate]);

  useEffect(() => {
    const existing = flowHistoryRef.current.find(pt => pt.time === stepElapsedSec);
    if (!existing) {
      flowHistoryRef.current.push({
        time: stepElapsedSec,
        actualRate: currentActualRate,
        targetRate,
      });
    }
  }, [stepElapsedSec, currentActualRate, targetRate]);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setDimensions({ width, height });
        }
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const { width, height } = dimensions;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const padL = 36;
    const padR = 12;
    const padT = 10;
    const padB = 18;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;

    ctx.clearRect(0, 0, width, height);

    const maxFlow = Math.max(6, Math.ceil(targetRate * 1.35));
    const maxTime = Math.max(stepTotalSec, 30);

    const getX = (t: number) => padL + (Math.min(t, maxTime) / maxTime) * chartW;
    const getY = (flow: number) => padT + chartH - (Math.min(flow, maxFlow) / maxFlow) * chartH;

    // Warm stone grid lines and Y-axis ticks
    const yTicks = [0, Math.round(maxFlow / 2), maxFlow];
    ctx.font = '500 8.5px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = 'rgba(240, 238, 235, 0.35)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    yTicks.forEach(tickVal => {
      const y = getY(tickVal);
      ctx.beginPath();
      ctx.strokeStyle = tickVal === 0 ? 'rgba(255, 248, 235, 0.09)' : 'rgba(255, 248, 235, 0.04)';
      ctx.lineWidth = 1;
      ctx.moveTo(padL, y);
      ctx.lineTo(width - padR, y);
      ctx.stroke();

      ctx.fillText(`${tickVal}g/s`, padL - 5, y);
    });

    // X-axis time ticks
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const xTicks = [0, Math.round(maxTime / 2), maxTime];
    xTicks.forEach(tVal => {
      const x = getX(tVal);
      ctx.fillText(`${tVal}s`, x, height - padB + 4);
    });

    // Pour window background highlight + optimal flow tolerance band
    if (pourTargetSec > 0) {
      const pourEndX = getX(pourTargetSec);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.045)';
      ctx.fillRect(padL, padT, pourEndX - padL, chartH);

      if (targetRate > 0) {
        const bandTop = getY(Math.min(maxFlow, targetRate + 0.6));
        const bandBot = getY(Math.max(0, targetRate - 0.6));
        ctx.fillStyle = 'rgba(251, 191, 36, 0.09)';
        ctx.fillRect(padL, bandTop, pourEndX - padL, bandBot - bandTop);
      }

      ctx.beginPath();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.32)';
      ctx.moveTo(pourEndX, padT);
      ctx.lineTo(pourEndX, padT + chartH);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Target flow rate line
    if (targetRate > 0) {
      const targetY = getY(targetRate);
      const pourEndX = getX(pourTargetSec);

      ctx.beginPath();
      ctx.setLineDash([3.5, 3.5]);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.moveTo(padL, targetY);
      ctx.lineTo(pourEndX, targetY);
      ctx.lineTo(pourEndX, getY(0));
      ctx.lineTo(getX(maxTime), getY(0));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Actual flow rate smooth curve with warm glow
    const data = flowHistoryRef.current;
    if (data.length > 0) {
      const areaGrad = ctx.createLinearGradient(0, padT, 0, padT + chartH);
      areaGrad.addColorStop(0, 'rgba(251, 191, 36, 0.32)');
      areaGrad.addColorStop(0.7, 'rgba(245, 158, 11, 0.08)');
      areaGrad.addColorStop(1, 'rgba(245, 158, 11, 0.0)');

      ctx.beginPath();
      ctx.moveTo(getX(data[0].time), getY(data[0].actualRate));
      for (let i = 1; i < data.length; i++) {
        const prev = data[i - 1];
        const curr = data[i];
        const cx = (getX(prev.time) + getX(curr.time)) / 2;
        const cy = (getY(prev.actualRate) + getY(curr.actualRate)) / 2;
        ctx.quadraticCurveTo(getX(prev.time), getY(prev.actualRate), cx, cy);
      }
      const last = data[data.length - 1];
      ctx.lineTo(getX(last.time), getY(last.actualRate));
      ctx.lineTo(getX(last.time), getY(0));
      ctx.lineTo(getX(data[0].time), getY(0));
      ctx.closePath();
      ctx.fillStyle = areaGrad;
      ctx.fill();

      // Glowing stroke
      ctx.save();
      ctx.shadowColor = 'rgba(251, 191, 36, 0.55)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(getX(data[0].time), getY(data[0].actualRate));
      for (let i = 1; i < data.length; i++) {
        const prev = data[i - 1];
        const curr = data[i];
        const cx = (getX(prev.time) + getX(curr.time)) / 2;
        const cy = (getY(prev.actualRate) + getY(curr.actualRate)) / 2;
        ctx.quadraticCurveTo(getX(prev.time), getY(prev.actualRate), cx, cy);
      }
      ctx.lineTo(getX(last.time), getY(last.actualRate));
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();

      // Current playhead vertical guide + dot
      const curX = getX(stepElapsedSec);
      const curY = getY(currentActualRate);

      ctx.beginPath();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.22)';
      ctx.lineWidth = 1;
      ctx.moveTo(curX, curY);
      ctx.lineTo(curX, getY(0));
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(curX, curY, 6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(curX, curY, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = '#fef3c7';
      ctx.fill();
    }
  }, [dimensions, stepElapsedSec, stepTotalSec, pourTargetSec, targetRate, currentActualRate, isPouring]);

  const flowDiff = currentActualRate - targetRate;
  const flowStatusZh = !isRunning
    ? '已凍結 · 暫停中'
    : isWaiting
    ? '滴濾排氣中'
    : isPouring
    ? Math.abs(flowDiff) <= 0.6
      ? '水速極佳 · 穩定'
      : flowDiff > 0.6
      ? '注水偏快'
      : '注水偏慢'
    : '準備下一步';

  const flowStatusEn = !isRunning
    ? 'Frozen · Paused'
    : isWaiting
    ? 'Drawdown in progress'
    : isPouring
    ? Math.abs(flowDiff) <= 0.6
      ? 'Optimal Flow'
      : flowDiff > 0.6
      ? 'Fast Flow'
      : 'Slow Flow'
    : 'Ready for Next';

  return (
    <div
      className={`rounded-2xl border p-3 space-y-2 select-none transition-colors duration-300 ${
        !isRunning
          ? 'bg-[#17130e] border-amber-500/30'
          : 'bg-[#12100d] border-white/[0.06]'
      }`}
    >
      {/* Top Inline Flow Telemetry Line */}
      <div className="flex items-center justify-between text-[11px] font-mono gap-2">
        <div className="flex items-center gap-1.5 text-[#f0eeeb]/80 font-medium min-w-0">
          <Activity className={`w-3.5 h-3.5 shrink-0 ${!isRunning ? 'text-amber-300' : 'text-amber-400'}`} />
          <span className="font-semibold text-[#f0eeeb] truncate">{language === 'zh' ? '注水流速監控' : 'Flow Telemetry'}</span>
          <span
            className={`font-semibold px-1.5 py-0.5 rounded-md text-[10px] shrink-0 ${
              !isRunning
                ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40 font-bold'
                : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
            }`}
          >
            {language === 'zh' ? flowStatusZh : flowStatusEn}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
          <span className="text-[#f0eeeb]/45 flex items-center gap-1 text-[10px]">
            <span className="w-2 h-0.5 bg-amber-500/80 inline-block border-b border-dashed" />
            <span>{targetRate > 0 ? `${targetRate}g/s` : '--'}</span>
          </span>

          <span className="text-amber-300 font-bold flex items-center gap-1 text-[11px]">
            <span className={`w-1.5 h-1.5 rounded-full inline-block ${isRunning ? 'bg-amber-400 animate-pulse' : 'bg-amber-500'}`} />
            <span>
              {currentActualRate.toFixed(1)} <span className="font-normal text-[9px] text-[#f0eeeb]/45">g/s</span>
            </span>
          </span>
        </div>
      </div>

      {/* Canvas Container */}
      <div ref={containerRef} className="w-full h-[88px] relative rounded-xl bg-[#0a0907]/80 border border-white/[0.04] overflow-hidden">
        <canvas ref={canvasRef} className="w-full h-full block" />
        {!isRunning && (
          <div className="absolute inset-0 bg-black/35 backdrop-blur-[1px] flex items-center justify-center pointer-events-none">
            <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-amber-400 text-[#0a0a08] shadow-md">
              {language === 'zh' ? '流速監控已凍結' : 'TELEMETRY FROZEN'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
