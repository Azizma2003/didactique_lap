import { useEffect, useRef } from 'react';
import {
  Chart,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  RadarController,
  PointElement,
  LineElement,
  Filler,
  DoughnutController,
  ArcElement,
  Tooltip,
  Legend,
  type ChartConfiguration,
} from 'chart.js';

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  RadarController,
  PointElement,
  LineElement,
  Filler,
  DoughnutController,
  ArcElement,
  Tooltip,
  Legend
);

interface ChartCanvasProps {
  config: ChartConfiguration;
  heightClass?: string;
  ariaLabel: string;
  isDark?: boolean;
}

export function ChartCanvas({
  config,
  heightClass = 'h-72',
  ariaLabel,
  isDark = false,
}: ChartCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const tickColor = isDark ? '#94A3B8' : '#475569';
    const labelColor = isDark ? '#E2E8F0' : '#172033';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(100, 116, 139, 0.14)';

    const cloned = {
      ...config,
      options: {
        ...config.options,
        plugins: {
          ...config.options?.plugins,
          legend: config.options?.plugins?.legend
            ? {
                ...config.options.plugins.legend,
                labels: {
                  ...(config.options.plugins.legend.labels || {}),
                  color: labelColor,
                },
              }
            : undefined,
        },
        scales: config.options?.scales
          ? Object.fromEntries(
              Object.entries(config.options.scales).map(([axisKey, axisVal]) => {
                if (!axisVal || typeof axisVal !== 'object') return [axisKey, axisVal];
                const axisObj = axisVal as Record<string, unknown>;
                return [
                  axisKey,
                  {
                    ...axisObj,
                    ticks: {
                      ...((axisObj.ticks as Record<string, unknown>) || {}),
                      color: tickColor,
                      backdropColor: 'transparent',
                    },
                    grid:
                      axisObj.grid && (axisObj.grid as Record<string, unknown>).display === false
                        ? axisObj.grid
                        : {
                            ...((axisObj.grid as Record<string, unknown>) || {}),
                            color: gridColor,
                          },
                    angleLines: axisObj.angleLines
                      ? {
                          ...(axisObj.angleLines as Record<string, unknown>),
                          color: gridColor,
                        }
                      : undefined,
                    pointLabels: axisObj.pointLabels
                      ? {
                          ...(axisObj.pointLabels as Record<string, unknown>),
                          color: labelColor,
                        }
                      : undefined,
                  },
                ];
              })
            )
          : undefined,
      },
    } as ChartConfiguration;

    chartRef.current = new Chart(canvas, cloned);

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [config, isDark]);

  return (
    <div className={`relative w-full ${heightClass}`}>
      <canvas ref={canvasRef} aria-label={ariaLabel} role="img" />
    </div>
  );
}
