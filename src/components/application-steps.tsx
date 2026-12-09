import type { Locale } from "@/lib/locale";
import {
  applicationStepsCopy,
  type ApplicationStatus,
} from "./application-steps-copy";

/**
 * Aide intégrée, étape 4 (09/12/2026): « Ma demande ». The applicant reads
 * where the application stands (fill in, sent, read by the club, answer)
 * and what happens next, in one sentence. Shown to the applicant only.
 */
const stepOf: Record<ApplicationStatus, number> = {
  draft: 0,
  incomplete: 0,
  submitted: 1,
  review: 2,
  accepted: 3,
  waiting: 3,
  refused: 3,
  withdrawn: -1,
};

export function applicationStep(status: string) {
  return status in stepOf ? stepOf[status as ApplicationStatus] : -1;
}

export function ApplicationSteps({
  locale,
  status,
}: {
  locale: Locale;
  status: string;
}) {
  const t = applicationStepsCopy[locale];
  const current = applicationStep(status);
  const next = t.next[status as ApplicationStatus];
  return (
    <section
      className="application-steps"
      aria-labelledby="application-steps-title"
    >
      <h3 id="application-steps-title">{t.title}</h3>
      {current >= 0 && (
        <ol className="application-steps-list">
          {t.steps.map((label, i) => {
            // The answer step is done once the club answered; earlier steps are done once passed.
            const state =
              i < current || (i === 3 && current === 3)
                ? "done"
                : i === current
                  ? "current"
                  : "todo";
            return (
              <li
                key={label}
                className={`application-step ${state}`}
                aria-current={state === "current" ? "step" : undefined}
              >
                <span className="application-step-mark" aria-hidden="true">
                  {state === "done" ? "✓" : i + 1}
                </span>
                <span>
                  {label}
                  <span className="sr-only"> : {t.states[state]}</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {next && <p className="notice">{next}</p>}
    </section>
  );
}
