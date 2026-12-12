import { type FormEvent } from "react";
import { ClipboardPaste, ScanSearch, SendHorizontal, Sparkles } from "lucide-react";
import { Button } from "../../components/Button";
import { TextArea } from "../../components/TextArea";
import { Icon } from "../../components/Icon";
import { useToast } from "../../components/Toast";
import { useAppState, useAppDispatch } from "../../state/AppContext";
import { MIN_INPUT_CHARS, MAX_INPUT_CHARS } from "../../config";
import { EXAMPLE_REQUESTS } from "./exampleRequests";
import { review } from "../../engine/index";
import styles from "./HomeScreen.module.css";

const STEPS = [
  { icon: ClipboardPaste, text: "Paste the client's request" },
  { icon: ScanSearch, text: "Check confirmed, unclear and missing" },
  { icon: SendHorizontal, text: "Send one list of questions" },
];

export function HomeScreen() {
  const { input, inputError } = useAppState();
  const dispatch = useAppDispatch();
  const toast = useToast();

  function errorMessage(): string | null {
    if (inputError === "empty") return "Please enter a client request to review.";
    if (inputError === "tooShort")
      return `Your request is too short. Please enter at least ${MIN_INPUT_CHARS} characters.`;
    return null;
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) {
      dispatch({ type: "INPUT_ERROR", payload: "empty" });
      return;
    }
    if (trimmed.length < MIN_INPUT_CHARS) {
      dispatch({ type: "INPUT_ERROR", payload: "tooShort" });
      return;
    }
    dispatch({ type: "REVIEW_START" });
    const outcome = review(input);
    if (outcome.ok) {
      dispatch({ type: "REVIEW_SUCCESS", payload: outcome.result });
    } else {
      dispatch({ type: "REVIEW_FAILURE", payload: outcome.error });
    }
  }

  function loadExample() {
    dispatch({ type: "LOAD_EXAMPLE", payload: EXAMPLE_REQUESTS[0].text });
    toast.show("Example request loaded.", "info");
  }

  return (
    <section className={styles.screen} aria-labelledby="home-heading">
      <p className={styles.eyebrow} aria-hidden="true">
        From vague request to sendable brief
      </p>
      <h1 id="home-heading" className={styles.heading}>
        Review a client request
      </h1>
      <p className={styles.subtitle}>
        Paste a request below. BriefReady will label what is confirmed, what is
        unclear, and what is missing — with the client's exact words as evidence.
      </p>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.inputCard}>
          <TextArea
            label="Client request"
            value={input}
            onChange={(e) =>
              dispatch({ type: "SET_INPUT", payload: e.target.value })
            }
            placeholder="Paste the client's message here…"
            error={errorMessage()}
            helper="Paste one request. Your text stays in this browser."
            maxChars={MAX_INPUT_CHARS}
          />
        </div>

        <div className={styles.actions}>
          <Button type="submit" variant="primary" size="lg">
            <Icon icon={ScanSearch} size={18} />
            Review request
          </Button>
          <Button type="button" variant="secondary" onClick={loadExample}>
            <Icon icon={Sparkles} size={16} />
            Try an example
          </Button>
        </div>
      </form>

      <ol className={styles.steps} aria-label="How BriefReady works">
        {STEPS.map((step, i) => (
          <li key={step.text} className={styles.step}>
            <span className={styles.stepIndex} aria-hidden="true">
              {i + 1}
            </span>
            <span className={styles.stepIcon}>
              <Icon icon={step.icon} size={18} />
            </span>
            <span className={styles.stepText}>{step.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
