import React from 'react';

export const INPUT_CLASS =
  'w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-50 disabled:cursor-not-allowed';

const CONTROL_CLASS = 'w-4 h-4 text-indigo-600 border-slate-400 dark:border-slate-500 focus:ring-indigo-500 disabled:opacity-50';

interface FormStepProps {
  index: number;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

/** Numbered section separated by a rule, as in the Download Report mockup. */
export const FormStep: React.FC<FormStepProps> = ({ index, title, subtitle, children }) => (
  <section className="py-4 border-b border-slate-200 dark:border-slate-700 last:border-b-0 space-y-3">
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-800 dark:text-white">
        {index}. {title}
      </h4>
      {subtitle && <p className="text-xs text-slate-500 dark:text-gray-400 mt-1">{subtitle}</p>}
    </div>
    {children}
  </section>
);

interface ChoiceProps {
  label: React.ReactNode;
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
}

export const RadioOption: React.FC<ChoiceProps & { name: string }> = ({ name, label, checked, onChange, disabled }) => (
  <label className={`flex items-center gap-3 text-sm text-slate-800 dark:text-gray-200 ${disabled ? 'opacity-50' : 'cursor-pointer'}`}>
    <input type="radio" name={name} checked={checked} onChange={onChange} disabled={disabled} className={CONTROL_CLASS} />
    {label}
  </label>
);

export const CheckboxOption: React.FC<ChoiceProps> = ({ label, checked, onChange, disabled }) => (
  <label className={`flex items-center gap-3 text-sm text-slate-800 dark:text-gray-200 ${disabled ? 'opacity-50' : 'cursor-pointer'}`}>
    <input type="checkbox" checked={checked} onChange={onChange} disabled={disabled} className={`${CONTROL_CLASS} rounded`} />
    {label}
  </label>
);

export const ToggleOption: React.FC<ChoiceProps> = ({ label, checked, onChange, disabled }) => (
  <label className={`flex items-center justify-between text-sm text-slate-800 dark:text-gray-200 ${disabled ? 'opacity-50' : 'cursor-pointer'}`}>
    {label}
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      disabled={disabled}
      className={`relative w-9 h-5 rounded-full transition-colors ${checked ? 'bg-indigo-500' : 'bg-slate-300 dark:bg-slate-600'}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${checked ? 'translate-x-4' : ''}`} />
    </button>
  </label>
);

interface InlineFieldProps {
  label: string;
  children: React.ReactNode;
}

export const InlineField: React.FC<InlineFieldProps> = ({ label, children }) => (
  <div className="flex items-center gap-3 min-w-0">
    <span className="w-16 shrink-0 text-sm text-slate-600 dark:text-gray-300">{label}</span>
    <div className="flex-1 min-w-0 [&_input]:min-w-0">{children}</div>
  </div>
);

interface FormatCardProps {
  label: string;
  icon: React.ReactNode;
  tone: string;
  checked: boolean;
  onSelect: () => void;
  disabled?: boolean;
}

export const FormatCard: React.FC<FormatCardProps> = ({ label, icon, tone, checked, onSelect, disabled }) => (
  <label
    className={`flex-1 flex items-center gap-3 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
      checked ? 'border-indigo-500 ring-1 ring-indigo-500' : 'border-slate-300 dark:border-slate-600'
    }`}
  >
    <input type="radio" name="reportFormat" checked={checked} onChange={onSelect} disabled={disabled} className={CONTROL_CLASS} />
    <span className={`flex flex-1 items-center justify-center gap-2 px-3 py-2 rounded-md border text-sm font-medium ${tone}`}>
      {icon}
      {label}
    </span>
  </label>
);
