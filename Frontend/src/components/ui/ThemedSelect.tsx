import React from 'react';
import { FloatingDropdown, type DropdownOption } from './FloatingDropdown';

type SelectOption = {
  value?: string | number;
  children?: React.ReactNode;
  disabled?: boolean;
};

export type ThemedSelectProps = Omit<
  React.SelectHTMLAttributes<HTMLSelectElement>,
  'onChange' | 'value' | 'defaultValue'
> & {
  value?: string | number;
  defaultValue?: string | number;
  onChange?: React.ChangeEventHandler<HTMLSelectElement>;
};

function optionLabel(children: React.ReactNode): string {
  return React.Children.toArray(children)
    .map((child) => (typeof child === 'string' || typeof child === 'number' ? String(child) : ''))
    .join('')
    .trim();
}

export function ThemedSelect({
  children,
  value,
  defaultValue,
  onChange,
  className,
  disabled,
  name,
  id,
  ...selectProps
}: ThemedSelectProps) {
  const options = React.Children.toArray(children)
    .filter((child): child is React.ReactElement<SelectOption> =>
      React.isValidElement(child) && child.type === 'option'
    )
    .map<DropdownOption<string>>((child) => ({
      value: String(child.props.value ?? ''),
      label: optionLabel(child.props.children),
      disabled: child.props.disabled,
    }));

  const selectedValue = value !== undefined ? String(value) : defaultValue !== undefined ? String(defaultValue) : '';
  const selectedOption = options.find((option) => option.value === selectedValue);

  const handleChange = (nextValue: string) => {
    if (!onChange) return;

    const target = {
      ...selectProps,
      name: name ?? '',
      value: nextValue,
    } as unknown as HTMLSelectElement;

    onChange({
      target,
      currentTarget: target,
    } as React.ChangeEvent<HTMLSelectElement>);
  };

  return (
    <FloatingDropdown
      options={options}
      value={selectedOption?.value}
      onChange={handleChange}
      placeholder={options[0]?.label || 'Select an option'}
      disabled={disabled}
      id={id}
      className={className}
    />
  );
}

export default ThemedSelect;
