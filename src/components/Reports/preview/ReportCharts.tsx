import React from 'react';
import {
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ReportStakeholderCharts, ReportTrendPoint } from '../../../types/reportStakeholderPayload';
import { formatPercent } from './formatPercent';

const RESULT_COLORS = { passed: '#10B981', failed: '#EF4444', skipped: '#6B7280', passRate: '#2563EB' };

const CHART_HEIGHT = 260;

export const ReportResultsPie: React.FC<{ charts?: ReportStakeholderCharts }> = ({ charts }) => {
  const slices = (charts?.pie_breakdown ?? []).filter((slice) => slice.value > 0);
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);

  if (total === 0) {
    return <p className="text-sm text-slate-500 dark:text-gray-400">No executions to display.</p>;
  }

  return (
    <div className="flex items-center gap-6">
      <div className="w-1/2" style={{ height: CHART_HEIGHT }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie data={slices} dataKey="value" nameKey="label" innerRadius="45%" outerRadius="85%" isAnimationActive={false}>
              {slices.map((slice) => (
                <Cell key={slice.label} fill={slice.color ?? RESULT_COLORS.skipped} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="space-y-2 text-sm">
        {slices.map((slice) => (
          <li key={slice.label} className="flex items-center gap-2 text-slate-700 dark:text-gray-200">
            <span className="inline-block w-3 h-3 rounded-sm" style={{ backgroundColor: slice.color }} />
            {slice.label}: <strong>{slice.value}</strong> ({formatPercent((slice.value / total) * 100)})
          </li>
        ))}
      </ul>
    </div>
  );
};

interface ReportTrendChartProps {
  points: ReportTrendPoint[];
  isSingleRun: boolean;
}

export const ReportTrendChart: React.FC<ReportTrendChartProps> = ({ points, isSingleRun }) => {
  if (points.length === 0) {
    return <p className="text-sm text-slate-500 dark:text-gray-400">Not enough data to draw a trend.</p>;
  }

  return (
    <div style={{ height: CHART_HEIGHT }}>
      <ResponsiveContainer>
        <LineChart data={points} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} />
          {isSingleRun ? (
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
          ) : (
            <YAxis domain={[0, 100]} tickFormatter={(v: number) => `${v}%`} tick={{ fontSize: 12 }} />
          )}
          <Tooltip
            labelFormatter={(label, payload) => {
              const run = payload?.[0]?.payload?.test_run;
              return run ? `${run} (${label})` : String(label);
            }}
            formatter={(value: number, name: string) =>
              isSingleRun ? [value, name] : [formatPercent(Number(value)), name]
            }
          />
          <Legend />
          {isSingleRun ? (
            <>
              <Line type="monotone" dataKey="passed" name="Passed" stroke={RESULT_COLORS.passed} isAnimationActive={false} />
              <Line type="monotone" dataKey="failed" name="Failed" stroke={RESULT_COLORS.failed} isAnimationActive={false} />
              <Line type="monotone" dataKey="skipped" name="Skipped" stroke={RESULT_COLORS.skipped} isAnimationActive={false} />
            </>
          ) : (
            <Line type="monotone" dataKey="pass_rate" name="Pass Rate" stroke={RESULT_COLORS.passRate} isAnimationActive={false} dot={{ r: 4 }}>
              <LabelList dataKey="pass_rate" position="top" formatter={(value: number) => formatPercent(value)} />
            </Line>
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
