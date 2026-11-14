import React from 'react';
import type { CustomFieldDef } from '../../types/crm';
import { FloatingDropdown } from '../ui/FloatingDropdown';

interface CustomFieldRendererProps {
  definitions: CustomFieldDef[];
  values: Record<string, any>;
  onChange: (key: string, value: any) => void;
  disabled?: boolean;
}

export const CustomFieldRenderer: React.FC<CustomFieldRendererProps> = ({
  definitions,
  values,
  onChange,
  disabled = false,
}) => {
  if (!definitions || definitions.length === 0) return null;

  const inputCls =
    'w-full rounded-lg border border-[#ECE0D6] bg-white px-3 py-2 text-sm text-[#1A1A1A] placeholder:text-[#9B9B9B] focus:outline-none focus:ring-2 focus:ring-[#f97316]/25 focus:border-[#f97316] transition-all disabled:bg-slate-50 disabled:opacity-60';

  return (
    <div className="space-y-3 pt-2">
      <div className="border-t border-[#ECE0D6] pt-3">
        <h4 className="text-xs font-semibold text-[#6B6B6B] uppercase tracking-wider mb-2">
          Custom Fields
        </h4>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {definitions.map((field) => {
          const val = values[field.name];

          if (field.type === 'boolean') {
            return (
              <label
                key={field._id}
                className="flex items-center gap-2 p-2.5 rounded-lg border border-[#ECE0D6] bg-[#FBF8F4] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={Boolean(val)}
                  disabled={disabled}
                  onChange={(e) => onChange(field.name, e.target.checked)}
                  className="rounded border-[#ECE0D6] text-[#f97316] focus:ring-[#f97316]/25"
                />
                <span className="text-xs font-medium text-[#1A1A1A]">{field.label}</span>
                {field.required && <span className="text-[#DC2626] text-xs">*</span>}
              </label>
            );
          }

          if (field.type === 'select') {
            return (
              <div key={field._id}>
                <FloatingDropdown
                  label={field.label}
                  value={String(val || '')}
                  disabled={disabled}
                  onChange={(v) => onChange(field.name, v)}
                  options={[
                    { value: '', label: `Select ${field.label}` },
                    ...(field.options || []).map((opt) => ({ value: opt, label: opt })),
                  ]}
                />
              </div>
            );
          }

          if (field.type === 'number') {
            return (
              <div key={field._id}>
                <label className="block text-xs font-medium text-[#6B6B6B] mb-1">
                  {field.label} {field.required && <span className="text-[#DC2626]">*</span>}
                </label>
                <input
                  type="number"
                  value={val !== undefined && val !== null ? val : ''}
                  disabled={disabled}
                  onChange={(e) => onChange(field.name, e.target.value === '' ? '' : Number(e.target.value))}
                  className={inputCls}
                  placeholder={`Enter ${field.label}`}
                />
              </div>
            );
          }

          if (field.type === 'date') {
            return (
              <div key={field._id}>
                <label className="block text-xs font-medium text-[#6B6B6B] mb-1">
                  {field.label} {field.required && <span className="text-[#DC2626]">*</span>}
                </label>
                <input
                  type="date"
                  value={val ? String(val).split('T')[0] : ''}
                  disabled={disabled}
                  onChange={(e) => onChange(field.name, e.target.value)}
                  className={inputCls}
                />
              </div>
            );
          }

          // Default: text
          return (
            <div key={field._id}>
              <label className="block text-xs font-medium text-[#6B6B6B] mb-1">
                {field.label} {field.required && <span className="text-[#DC2626]">*</span>}
              </label>
              <input
                type="text"
                value={val || ''}
                disabled={disabled}
                onChange={(e) => onChange(field.name, e.target.value)}
                className={inputCls}
                placeholder={`Enter ${field.label}`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
