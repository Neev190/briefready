import { Modal } from "../../components/Modal";
import { useAppDispatch } from "../../state/AppContext";

interface PrivacyModalProps {
  open: boolean;
}

export function PrivacyModal({ open }: PrivacyModalProps) {
  const dispatch = useAppDispatch();

  function handleClose() {
    dispatch({ type: "CLOSE_MODAL" });
  }

  return (
    <Modal open={open} onClose={handleClose} title="Your text stays in your browser">
      <p style={{ marginTop: 0 }}>
        BriefReady processes everything locally. The text you paste is never
        sent to a server, stored in a database, or shared with any third party.
      </p>
      <p>
        When you close or refresh the tab, your text and results are gone.
        Nothing is saved. No analytics collect your request text.
      </p>
      <p style={{ marginBottom: 0 }}>
        <strong>Labels are suggestions.</strong> The classifier uses pattern
        matching, not AI. Check every label before acting on it.
      </p>
    </Modal>
  );
}
