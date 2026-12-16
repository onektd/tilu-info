import styles from "./TiluLogo.module.css";

interface TiluLogoProps {
  size?: "xs" | "sm" | "md" | "lg";
}

export function TiluLogo({ size = "md" }: TiluLogoProps) {
  return (
    <div className={`${styles.logoWrap} ${styles[size]}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/tilu-unofficial.svg"
        alt="Tilu Info"
        width={573}
        height={287}
        className={styles.logoImg}
      />
    </div>
  );
}
