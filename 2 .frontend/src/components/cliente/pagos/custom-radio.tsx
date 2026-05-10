import React from 'react';

export function CustomRadio({ checked }: { checked: boolean }) {
  return (
    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${checked ? 'border-primary' : 'border-muted-foreground/50'}`}>
      {checked && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
    </div>
  );
}
