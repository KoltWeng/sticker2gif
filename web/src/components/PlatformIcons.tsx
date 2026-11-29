interface PlatformIconProps {
  platform: "x" | "telegram" | "line";
  size?: number;
}

export function PlatformAppIcon({ platform, size = 34 }: PlatformIconProps) {
  if (platform === "x") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="app-icon-svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="xBg" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#262629" />
            <stop offset="100%" stopColor="#09090b" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="url(#xBg)" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
        <path
          d="M22.29 18.23L30.14 9.1H28.28L21.46 17.02L16.02 9.1H9.74L17.97 21.08L9.74 30.65H11.6L18.8 22.28L24.55 30.65H30.83L22.29 18.23ZM19.74 21.19L18.91 20L12.27 10.5H15.13L20.49 18.17L21.32 19.36L28.28 29.32H25.42L19.74 21.19Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  if (platform === "telegram") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="app-icon-svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="tgBg" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#37aee2" />
            <stop offset="100%" stopColor="#1e96c8" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="url(#tgBg)" />
        <path
          d="M29.8 11.4L26.2 28.4C25.93 29.6 25.22 29.9 24.22 29.33L18.75 25.3L16.11 27.84C15.82 28.13 15.57 28.38 15.01 28.38L15.4 22.81L25.55 13.64C25.99 13.25 25.45 13.03 24.87 13.42L12.33 21.32L6.93 19.63C5.76 19.26 5.74 18.46 7.18 17.9L28.29 9.77C29.27 9.4 30.13 9.99 29.8 11.4Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="app-icon-svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="lineBg" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#08d65d" />
          <stop offset="100%" stopColor="#06b54e" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="10" fill="url(#lineBg)" />
      <path
        d="M32 18.7C32 13.35 26.62 9 20 9C13.38 9 8 13.35 8 18.7C8 23.5 12.26 27.51 18.02 28.27C18.41 28.35 18.94 28.53 19.07 28.86C19.19 29.16 19.15 29.64 19.11 29.95L18.94 30.98C18.89 31.28 18.7 32.16 19.97 31.63C21.24 31.09 26.82 27.6 29.32 24.72C31.06 22.82 32 20.86 32 18.7Z"
        fill="#FFFFFF"
      />
      <text
        x="20"
        y="21.4"
        textAnchor="middle"
        fill="#06b54e"
        fontSize="7.4"
        fontWeight="900"
        fontFamily="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif"
        letterSpacing="0.2"
      >
        LINE
      </text>
    </svg>
  );
}
