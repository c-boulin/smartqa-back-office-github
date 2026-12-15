import React from 'react';

interface ReportSectionProps {
  title: string;
  children: React.ReactNode;
  className?: string;
}

export const ReportSection: React.FC<ReportSectionProps> = ({ title, children, className = '' }) => (
  <section className={`bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 ${className}`}>
    <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-gray-200 mb-4 border-l-4 border-blue-600 pl-2">
      {title}
    </h3>
    {children}
  </section>
);

export interface TableColumn<T> {
  header: string;
  render: (row: T) => React.ReactNode;
  numeric?: boolean;
}

interface DataTableProps<T> {
  columns: TableColumn<T>[];
  rows: T[];
  emptyMessage: string;
}

export function DataTable<T>({ columns, rows, emptyMessage }: DataTableProps<T>) {
  if (rows.length === 0) {
    return <p className="text-sm text-slate-500 dark:text-gray-400">{emptyMessage}</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-gray-300">
            {columns.map((column) => (
              <th key={column.header} className={`px-3 py-2 font-semibold ${column.numeric ? 'text-right' : 'text-left'}`}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-b border-slate-100 dark:border-slate-700 last:border-b-0 text-slate-800 dark:text-gray-200">
              {columns.map((column) => (
                <td key={column.header} className={`px-3 py-2 align-top ${column.numeric ? 'text-right tabular-nums' : ''}`}>
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface MetaRow {
  label: string;
  value?: string | null;
}

export const ReportMetaList: React.FC<{ rows: MetaRow[] }> = ({ rows }) => (
  <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm">
    {rows
      .filter((row) => row.value)
      .map((row) => (
        <React.Fragment key={row.label}>
          <dt className="font-medium text-slate-500 dark:text-gray-400">{row.label}</dt>
          <dd className="text-slate-900 dark:text-white">{row.value}</dd>
        </React.Fragment>
      ))}
  </dl>
);
