interface IceLoaderProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

export function IceLoader({ size = 'md', label }: IceLoaderProps) {
  return (
    <div className="inline-flex flex-col items-center justify-center gap-2">
      <div className="ice-loader-stage" data-size={size} aria-hidden="true">
        <div className="ice-frost-aura" />
        <div className="ice-cube">
          <div />
          <div />
          <div />
          <div />
          <div />
          <div />
        </div>
        <span className="ice-frost-particle" />
        <span className="ice-frost-particle" />
        <span className="ice-frost-particle" />
        <span className="ice-frost-particle" />
      </div>
      {label && (
        <p className="text-xs font-semibold tracking-wide text-[#0a2e63]">
          {label}
        </p>
      )}
    </div>
  );
}
