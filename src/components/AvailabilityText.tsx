import { formatAvailabilityLabel } from '../lib/supabase';
import type { AvailabilityStatus } from '../types/gallery';

interface AvailabilityTextProps {
  availability: AvailabilityStatus | string;
  className?: string;
}

export function AvailabilityText({ availability, className = '' }: AvailabilityTextProps) {
  const label = formatAvailabilityLabel(availability);
  const normalized = availability.toLowerCase();

  let colorClass = 'text-[#5E5952]';
  if (normalized === 'available') {
    colorClass = 'text-[#1F4E3D]';
  } else if (normalized === 'reserved') {
    colorClass = 'text-[#7A5C3E]';
  } else if (normalized === 'sold') {
    colorClass = 'text-[#733A2D]';
  }

  return (
    <span className={`text-xs font-medium tracking-wide whitespace-nowrap ${colorClass} ${className}`}>
      {label}
    </span>
  );
}
