import Link from "next/link";
import type { Locale } from "@/lib/locale";
import { Card, PageHeader } from "./ui";
import { joinCopy } from "./join-copy";

/** Aide intégrée, étape 4: the steps of a journey, numbered, under its card. */
function Steps({ label, steps }: { label: string; steps: readonly string[] }) {
  return (
    <ol className="join-steps" aria-label={label}>
      {steps.map((s) => (
        <li key={s}>{s}</li>
      ))}
    </ol>
  );
}

/** « Créer un compte » (wave 16, I1): who invites whom, no sign-up form. */
export function Join({ locale, contact }: { locale: Locale; contact: string | null }) {
  const t = joinCopy[locale];
  return (
    <main id="main" className="access join">
      <PageHeader title={t.title} subtitle={t.subtitle} />
      <div className="join-grid">
        <Card title={t.playerTitle} icon="players">
          <p>{t.playerText}</p>
          <p className="muted">{t.newPlayer}</p>
          <Steps label={t.steps} steps={t.playerSteps} />
          <p>
            <Link className="button secondary" href={`/${locale}/registrations/mine`}>{t.follow}</Link>
          </p>
        </Card>
        <Card title={t.presidentTitle} icon="whistle">
          <p>{t.presidentText}</p>
          <Steps label={t.steps} steps={t.presidentSteps} />
        </Card>
        <Card title={t.independentTitle} icon="home">
          <p>{t.independentText}</p>
          <Steps label={t.steps} steps={t.independentSteps} />
          <p>
            <Link className="button" href={`/${locale}/join/club`}>
              {t.independentAction}
            </Link>
          </p>
        </Card>
        <Card title={t.federationTitle} icon="landmark">
          {contact ? (
            <p>
              {t.federationText} <a href={`mailto:${contact}`}>{contact}</a>
            </p>
          ) : (
            <p>{t.federationNoAddress}</p>
          )}
          <Steps label={t.steps} steps={t.federationSteps} />
        </Card>
        <Card title={t.invitedTitle} icon="inbox">
          <p>{t.invitedText}</p>
          <Steps label={t.steps} steps={t.invitedSteps} />
        </Card>
      </div>
      <p className="row-actions">
        <Link className="button secondary" href={`/${locale}/access`}>{t.back}</Link>
        <Link className="button secondary" href={`/${locale}/guide/help`}>{t.help}</Link>
      </p>
    </main>
  );
}
