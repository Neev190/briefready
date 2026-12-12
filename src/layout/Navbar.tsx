import { Moon, Sun, Shield } from "lucide-react";
import { Icon } from "../components/Icon";
import { useTheme } from "../hooks/useTheme";
import { useAppDispatch } from "../state/AppContext";
import styles from "./Navbar.module.css";

export function Navbar() {
  const { effective, setTheme } = useTheme();
  const dispatch = useAppDispatch();

  function toggleTheme() {
    setTheme(effective === "dark" ? "light" : "dark");
  }

  function openPrivacy() {
    dispatch({ type: "OPEN_MODAL", payload: "privacy" });
  }

  return (
    <header className={styles.navbar} role="banner">
      <a href="/" className={styles.wordmark} aria-label="BriefReady home">
        BriefReady
      </a>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.privacyPill}
          onClick={openPrivacy}
          aria-label="Privacy information"
        >
          <Icon icon={Shield} size={14} />
          Text stays in your browser
        </button>

        <button
          type="button"
          className={styles.themeToggle}
          onClick={toggleTheme}
          aria-label={
            effective === "dark" ? "Switch to light mode" : "Switch to dark mode"
          }
        >
          {effective === "dark" ? (
            <Icon icon={Sun} size={18} />
          ) : (
            <Icon icon={Moon} size={18} />
          )}
        </button>
      </div>
    </header>
  );
}
