interface LogoProps {
  size?: number;
  className?: string;
}

/** Official DeskFlow focus-clock squircle mark rendered in monochrome crisp white */
export function DeskFlowLogo({ size = 28, className = "" }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      width={size}
      height={size}
      className={`group/logo shrink-0 ${className}`}
      aria-label="DeskFlow logo"
    >
      <rect
        x="4"
        y="4"
        width="120"
        height="120"
        rx="30"
        fill="#FFFFFF"
        className="transition-transform duration-300"
      />
      <circle
        cx="64"
        cy="64"
        r="34"
        fill="none"
        stroke="#09090B"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M64 43v21l14 8.5"
        fill="none"
        stroke="#09090B"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="origin-[64px_64px] transition-transform duration-500 ease-out group-hover/logo:rotate-12"
      />
      <circle cx="64" cy="64" r="5.5" fill="#09090B" />
    </svg>
  );
}
