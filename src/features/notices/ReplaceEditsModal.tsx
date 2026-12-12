import { Modal } from "../../components/Modal";
import { Button } from "../../components/Button";
import { useAppDispatch } from "../../state/AppContext";
import { review } from "../../engine/index";

interface ReplaceEditsModalProps {
  open: boolean;
  input: string;
}

export function ReplaceEditsModal({ open, input }: ReplaceEditsModalProps) {
  const dispatch = useAppDispatch();

  function handleKeep() {
    dispatch({ type: "CLOSE_MODAL" });
  }

  function handleReplace() {
    dispatch({ type: "CLOSE_MODAL" });
    dispatch({ type: "REVIEW_START" });
    const outcome = review(input);
    if (outcome.ok) {
      dispatch({ type: "REVIEW_SUCCESS", payload: outcome.result });
    } else {
      dispatch({ type: "REVIEW_FAILURE", payload: outcome.error });
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleKeep}
      title="Replace your edits?"
      role="alertdialog"
      actions={
        <>
          <Button variant="secondary" onClick={handleKeep}>
            Keep my edits
          </Button>
          <Button variant="primary" onClick={handleReplace}>
            Replace and review again
          </Button>
        </>
      }
    >
      <p>
        You have made edits to the brief or questions. Running a new review
        will replace your edits with fresh results.
      </p>
    </Modal>
  );
}
