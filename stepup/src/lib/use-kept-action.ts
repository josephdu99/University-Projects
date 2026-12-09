"use client";

import { startTransition, useActionState, useCallback, useEffect, useRef } from "react";

/**
 * `useActionState`, submitted so the form keeps what people typed.
 *
 * React 19 resets every field of a `<form action={…}>` once its action
 * finishes, whether it worked or not. So a server-side "that email already
 * has an account" or "wrong password" emptied the whole form, and people had
 * to type everything again. Submitting through `onSubmit` skips that reset.
 * A form that should clear after it worked (a new password, a venue just
 * added) says so with `resetWhen`.
 *
 * Use it as `<form onSubmit={submit}>` in place of `<form action={…}>`.
 */
export function useKeptActionState<S>(
  action: (state: Awaited<S>, payload: FormData) => S | Promise<S>,
  initial: Awaited<S>,
  resetWhen?: (state: Awaited<S>) => boolean,
) {
  const [state, dispatch, pending] = useActionState(action, initial);
  const form = useRef<HTMLFormElement | null>(null);
  const shouldReset = useRef(resetWhen);
  useEffect(() => {
    shouldReset.current = resetWhen;
  });

  useEffect(() => {
    if (shouldReset.current?.(state)) form.current?.reset();
  }, [state]);

  const submit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      form.current = e.currentTarget;
      // The button that was pressed, so its name and value come along.
      const submitter = (e.nativeEvent as SubmitEvent).submitter;
      const data = new FormData(e.currentTarget, submitter instanceof HTMLButtonElement || submitter instanceof HTMLInputElement ? submitter : null);
      startTransition(() => dispatch(data));
    },
    [dispatch],
  );

  return [state, submit, pending] as const;
}
