import styles from "./TiluLogo.module.css";

interface TiluLogoProps {
  size?: "xs" | "sm" | "md" | "lg";
}

export function TiluLogo({ size = "md" }: TiluLogoProps) {
  return (
    <div className={`${styles.logoWrap} ${styles[size]}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/tilu_unofficial2.svg"
        alt="Tilu Info"
        width={1452}
        height={734}
        className={styles.logoImg}
      />
    </div>
  );
}
