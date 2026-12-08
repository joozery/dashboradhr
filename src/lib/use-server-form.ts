import { useToast } from "@/components/feedback/FeedbackProvider";
import { useActionState, useEffect, useRef, useTransition, type FormEvent } from "react";

type State = { error: string; saved: number };

/**
 * Wraps a Server Action for a <form>. Plain `<form action={fn}>` makes React 19 clear every field after
 * submit, even when the server answers with a validation error. Here the form is only reset on success
 * (so a popup reopens empty), and kept as typed on error.
 */
export function useServerForm(action: (prev: State, formData: FormData) => Promise<State>, initial: State, onSaved?: () => void, successMessage: string | false = "บันทึกเรียบร้อยแล้ว") {
  const toast = useToast();
  const [state, dispatch] = useActionState(action, initial);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLFormElement>(null);
  const notified = useRef(0);

  useEffect(() => {
    if (state.saved && state.saved !== notified.current) {
      notified.current = state.saved;
      ref.current?.reset();
      if (successMessage) toast.success(successMessage);
      onSaved?.();
    }
  }, [state.saved, onSaved, successMessage, toast]);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    start(() => dispatch(data));
  };
  return { state, pending, formProps: { ref, onSubmit } };
}
