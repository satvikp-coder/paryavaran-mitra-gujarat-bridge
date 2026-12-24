interface IssueIconProps {
  iconKey: string;
  className?: string;
}

/**
 * Custom editorial inline SVG icons for the 7 Gujarat civic/environmental issue categories.
 * Uniform 1.55px stroke weight matching the calm hairline visual system.
 */
export function IssueIcon({ iconKey, className = 'h-5 w-5' }: IssueIconProps) {
  const shared = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.55,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true as const,
  };

  switch (iconKey) {
    case 'factory':
      return (
        <svg {...shared}>
          <path d="M3 20h18" />
          <path d="M5 20V10l5 3V10l5 3V6h4v14" />
          <path d="M16 3.5c1.5-.8 2.5.4 3.5-.4" />
        </svg>
      );
    case 'waves':
      return (
        <svg {...shared}>
          <path d="M3 9c2.2 0 2.2-2 4.5-2S9.8 9 12 9s2.2-2 4.5-2S18.8 9 21 9" />
          <path d="M3 14c2.2 0 2.2-2 4.5-2s2.3 2 4.5 2 2.2-2 4.5-2 2.3 2 4.5 2" />
          <path d="M3 19c2.2 0 2.2-2 4.5-2s2.3 2 4.5 2 2.2-2 4.5-2 2.3 2 4.5 2" />
        </svg>
      );
    case 'volume':
      return (
        <svg {...shared}>
          <path d="M11 5L6 9H3v6h3l5 4V5z" />
          <path d="M15.5 8.5a5 5 0 010 7" />
          <path d="M18.8 5.6a9 9 0 010 12.8" />
        </svg>
      );
    case 'trees':
      return (
        <svg {...shared}>
          <path d="M12 20v-6" />
          <path d="M7.5 14h9l-2.6-4.5h1.6L12 4.5 8.5 9.5h1.6L7.5 14z" />
          <path d="M4 20h16" />
        </svg>
      );
    case 'landmark':
      return (
        <svg {...shared}>
          <path d="M3 20h18" />
          <path d="M4 10h16" />
          <path d="M12 4l8 6H4l8-6z" />
          <path d="M7 10v7" />
          <path d="M12 10v7" />
          <path d="M17 10v7" />
        </svg>
      );
    case 'sprout':
      return (
        <svg {...shared}>
          <path d="M12 20v-8" />
          <path d="M12 12C12 8 9 5.5 5 5.5c0 4 2.5 6.5 7 6.5z" />
          <path d="M12 14c0-3.5 2.5-6 6.5-6 0 3.5-2.5 6-6.5 6z" />
          <path d="M5 20h14" />
        </svg>
      );
    case 'flame':
      return (
        <svg {...shared}>
          <path d="M12 3c2.5 3 5 5.7 5 9.2a5 5 0 11-10 0c0-1.9.9-3.7 2-5.1.3 1.4 1.1 2.2 2 2.4-.5-2.3 0-4.6 1-6.5z" />
          <path d="M6 21h12" />
        </svg>
      );
    default:
      return (
        <svg {...shared}>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8v8" />
          <path d="M8 12h8" />
        </svg>
      );
  }
}
