interface MoneyInputProps {
  value: number;
  onChange: (value: number) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

const formatter = new Intl.NumberFormat('es-PY', {
  maximumFractionDigits: 0,
});

export function MoneyInput({
  value,
  onChange,
  placeholder = '0',
  className = '',
  disabled = false,
}: MoneyInputProps) {
  const displayValue = value > 0 ? formatter.format(Math.round(value)) : '';

  return (
    <input
      type="text"
      inputMode="numeric"
      disabled={disabled}
      placeholder={placeholder}
      value={displayValue}
      onChange={(e) => {
        const digits = e.target.value.replace(/\D/g, '');
        onChange(digits === '' ? 0 : Number(digits));
      }}
      className={className}
    />
  );
}
