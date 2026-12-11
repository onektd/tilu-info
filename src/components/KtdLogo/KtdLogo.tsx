import styles from "./KtdLogo.module.css";

interface KtdLogoProps {
  size?: "sm" | "md";
  className?: string;
}

export function KtdLogo({ size = "sm", className }: KtdLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 766 281.1"
      fill="currentColor"
      role="img"
      aria-label="ktd.one"
      className={[styles.logo, styles[size], className].filter(Boolean).join(" ")}
    >
      <polygon points="241.05 0 241.05 103.96 317.22 0 241.05 0" />
      <polygon points="243.45 180.64 241.05 183.85 241.05 281.1 315.29 281.1 243.45 180.64" />
      <path d="M766,82.58V0h-101.93c50.33,2.11,96.2,27.63,101.93,82.58Z" />
      <polygon points="147.75 281.1 169.57 281.1 169.57 0 147.65 0 147.75 281.1" />
      <polygon points="350.77 67.32 294.71 135.79 405.49 281.1 405.52 281.1 405.62 67.32 350.77 67.32" />
      <rect x="477.5" y="67.32" width="74.48" height="213.78" />
      <path d="M694.93,183.85v-87.69c0-18.32-11.51-29.83-35.34-29.83h-36.14v148.16h36.14c24.23,0,35.34-12.31,35.34-30.63Z" />
      <polygon points="0 91.68 0 281.1 144.31 281.1 0 91.68" />
      <path d="M662.63,281.1h103.37v-80.85c-5.8,54.58-52.47,79.57-103.37,80.85Z" />
      <polygon points="74.35 0 0 0 0 90.65 74.35 0" />
    </svg>
  );
}
