import styles from "./TiluLogo.module.css";

interface TiluLogoProps {
  size?: "sm" | "md" | "lg";
}

export function TiluLogo({ size = "md" }: TiluLogoProps) {
  return (
    <div className={`${styles.logoWrap} ${styles[size]}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/tilu-logo.png"
        alt="Tikkurilan lukio"
        width={1024}
        height={436}
        className={styles.logoImg}
      />
    </div>
  );
}
