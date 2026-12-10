// ============================================================
//  统一轻量矢量图标系统（1.75px 线性光学圆角风格，契合液态玻璃）
// ============================================================
import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function BaseIcon({ size = 16, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const IconPalette = (p: IconProps) => (
  <BaseIcon {...p}>
    <circle cx="13.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    <circle cx="17.5" cy="10.5" r="1" fill="currentColor" stroke="none" />
    <circle cx="8.5" cy="7.5" r="1" fill="currentColor" stroke="none" />
    <circle cx="6.5" cy="12.5" r="1" fill="currentColor" stroke="none" />
    <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.7-.75 1.7-1.68 0-.43-.17-.84-.44-1.14-.28-.3-.44-.7-.44-1.14 0-.93.75-1.68 1.68-1.68H16.5c3.04 0 5.5-2.46 5.5-5.5C22 5.95 17.52 2 12 2Z" />
  </BaseIcon>
);

export const IconType = (p: IconProps) => (
  <BaseIcon {...p}>
    <polyline points="4 7 4 4 20 4 20 7" />
    <line x1="9" y1="20" x2="15" y2="20" />
    <line x1="12" y1="4" x2="12" y2="20" />
  </BaseIcon>
);

export const IconLayout = (p: IconProps) => (
  <BaseIcon {...p}>
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <line x1="9" y1="4" x2="9" y2="20" />
    <line x1="9" y1="12" x2="21" y2="12" />
  </BaseIcon>
);

export const IconColumns = (p: IconProps) => (
  <BaseIcon {...p}>
    <rect x="3" y="4" width="5" height="16" rx="1.5" />
    <rect x="9.5" y="4" width="5" height="16" rx="1.5" />
    <rect x="16" y="4" width="5" height="16" rx="1.5" />
  </BaseIcon>
);

export const IconPosters = (p: IconProps) => (
  <BaseIcon {...p}>
    <rect x="3" y="3" width="14" height="18" rx="2.5" />
    <path d="M17 7h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9" />
    <circle cx="8" cy="8.5" r="1.5" />
    <path d="m3 16 4-4 3 3 3-3 4 4" />
  </BaseIcon>
);

export const IconMotion = (p: IconProps) => (
  <BaseIcon {...p}>
    <path d="M5 18 10 6" />
    <path d="m11 18 5-12" />
    <path d="m17 18 3-7" />
    <path d="M3 12h3" />
  </BaseIcon>
);

export const IconExport = (p: IconProps) => (
  <BaseIcon {...p}>
    <path d="M12 3v12" />
    <path d="m7 10 5 5 5-5" />
    <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
  </BaseIcon>
);

export const IconSparkles = (p: IconProps) => (
  <BaseIcon {...p}>
    <path d="m12 3 1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3Z" />
    <path d="M19 15v4" />
    <path d="M17 17h4" />
    <path d="M5 17v2" />
    <path d="M4 18h2" />
  </BaseIcon>
);

export const IconMenuFolder = (p: IconProps) => (
  <BaseIcon {...p}>
    <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
  </BaseIcon>
);

export const IconEye = (p: IconProps) => (
  <BaseIcon {...p}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </BaseIcon>
);

export const IconPlay = (p: IconProps) => (
  <BaseIcon {...p}>
    <polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none" />
  </BaseIcon>
);

export const IconPause = (p: IconProps) => (
  <BaseIcon {...p}>
    <rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none" />
    <rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none" />
  </BaseIcon>
);

export const IconStepPrev = (p: IconProps) => (
  <BaseIcon {...p}>
    <polyline points="15 18 9 12 15 6" />
    <line x1="6" y1="6" x2="6" y2="18" />
  </BaseIcon>
);

export const IconStepNext = (p: IconProps) => (
  <BaseIcon {...p}>
    <polyline points="9 18 15 12 9 6" />
    <line x1="18" y1="6" x2="18" y2="18" />
  </BaseIcon>
);

export const IconRestart = (p: IconProps) => (
  <BaseIcon {...p}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </BaseIcon>
);

export const IconMove = (p: IconProps) => (
  <BaseIcon {...p}>
    <polyline points="5 9 2 12 5 15" />
    <polyline points="9 5 12 2 15 5" />
    <polyline points="15 19 12 22 9 19" />
    <polyline points="19 9 22 12 19 15" />
    <line x1="2" y1="12" x2="22" y2="12" />
    <line x1="12" y1="2" x2="12" y2="22" />
  </BaseIcon>
);

export const IconTarget = (p: IconProps) => (
  <BaseIcon {...p}>
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="2.5" />
    <line x1="12" y1="2" x2="12" y2="5" />
    <line x1="12" y1="19" x2="12" y2="22" />
    <line x1="2" y1="12" x2="5" y2="12" />
    <line x1="19" y1="12" x2="22" y2="12" />
  </BaseIcon>
);

export const IconGrid = (p: IconProps) => (
  <BaseIcon {...p}>
    <rect x="3" y="3" width="18" height="18" rx="2.5" />
    <line x1="9" y1="3" x2="9" y2="21" />
    <line x1="15" y1="3" x2="15" y2="21" />
    <line x1="3" y1="9" x2="21" y2="9" />
    <line x1="3" y1="15" x2="21" y2="15" />
  </BaseIcon>
);

export const IconSun = (p: IconProps) => (
  <BaseIcon {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </BaseIcon>
);

export const IconMoon = (p: IconProps) => (
  <BaseIcon {...p}>
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </BaseIcon>
);

export const IconAuto = (p: IconProps) => (
  <BaseIcon {...p}>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <line x1="8" y1="20" x2="16" y2="20" />
    <line x1="12" y1="16" x2="12" y2="20" />
  </BaseIcon>
);

export const IconUpload = (p: IconProps) => (
  <BaseIcon {...p}>
    <path d="M12 15V3" />
    <path d="m7 8 5-5 5 5" />
    <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
  </BaseIcon>
);

export const IconShuffle = (p: IconProps) => (
  <BaseIcon {...p}>
    <polyline points="16 3 21 3 21 8" />
    <line x1="4" y1="20" x2="21" y2="3" />
    <polyline points="21 16 21 21 16 21" />
    <line x1="15" y1="15" x2="21" y2="21" />
    <line x1="4" y1="4" x2="9" y2="9" />
  </BaseIcon>
);

export const IconTrash = (p: IconProps) => (
  <BaseIcon {...p}>
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </BaseIcon>
);

export const IconChevronDown = (p: IconProps) => (
  <BaseIcon {...p}>
    <polyline points="6 9 12 15 18 9" />
  </BaseIcon>
);

export const IconCheck = (p: IconProps) => (
  <BaseIcon {...p}>
    <polyline points="20 6 9 17 4 12" />
  </BaseIcon>
);
