/**
 * Finances aux normes ASBL, étape 2 : le fichier de virements groupés SEPA
 * (pain.001.001.03), la version que documente Febelfin et que toutes les
 * banques belges importent. Fonction pure : un même lot rend toujours le même
 * fichier, octet pour octet.
 */
export const PAIN001_VERSION = "pain.001.001.03";

export type Pain001Payment = { endToEndId: string; name: string; iban: string; amountCents: number; remittance: string };
export type Pain001Input = {
  messageId: string;
  createdAt: Date;
  debtor: { name: string; iban: string; bic?: string | null };
  /** AAAA-MM-JJ */
  executionDate: string;
  payments: Pain001Payment[];
};

/** Le jeu de caractères latin de base de SEPA : le reste est translittéré ou remplacé par une espace. */
export function sepaText(value: string, max: number): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’‘`´]/g, "'")
    .replace(/[“”«»]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/œ/g, "oe")
    .replace(/Œ/g, "OE")
    .replace(/æ/g, "ae")
    .replace(/Æ/g, "AE")
    .replace(/ß/g, "ss")
    .replace(/[^A-Za-z0-9/\-?:().,'+ ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max)
    .trim();
}

/** « 12.34 » depuis 1234 centimes, sans passer par un nombre à virgule. */
export function sepaAmount(cents: number): string {
  if (!Number.isInteger(cents) || cents <= 0) throw new Error(`Montant SEPA invalide : ${cents}`);
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}

/** Un identifiant SEPA : 35 caractères au plus, lettres, chiffres et tirets. */
export const sepaId = (value: string) => value.replace(/[^A-Za-z0-9-]/g, "").slice(0, 35) || "NOTPROVIDED";

const xml = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const compact = (iban: string) => iban.replace(/\s+/g, "").toUpperCase();

export function buildPain001(input: Pain001Input): string {
  if (input.payments.length === 0) throw new Error("Un lot sans paiement");
  const total = input.payments.reduce((s, p) => s + p.amountCents, 0);
  const count = String(input.payments.length);
  const debtor = xml(sepaText(input.debtor.name, 70));
  const bic = input.debtor.bic ? compact(input.debtor.bic) : "";
  const id = xml(sepaId(input.messageId));
  const tx = input.payments
    .map(
      (p) => `      <CdtTrfTxInf>
        <PmtId>
          <EndToEndId>${xml(sepaId(p.endToEndId))}</EndToEndId>
        </PmtId>
        <Amt>
          <InstdAmt Ccy="EUR">${sepaAmount(p.amountCents)}</InstdAmt>
        </Amt>
        <Cdtr>
          <Nm>${xml(sepaText(p.name, 70))}</Nm>
        </Cdtr>
        <CdtrAcct>
          <Id>
            <IBAN>${xml(compact(p.iban))}</IBAN>
          </Id>
        </CdtrAcct>
        <RmtInf>
          <Ustrd>${xml(sepaText(p.remittance, 140))}</Ustrd>
        </RmtInf>
      </CdtTrfTxInf>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<Document xmlns="urn:iso:std:iso:20022:tech:xsd:${PAIN001_VERSION}" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <CstmrCdtTrfInitn>
    <GrpHdr>
      <MsgId>${id}</MsgId>
      <CreDtTm>${input.createdAt.toISOString().slice(0, 19)}</CreDtTm>
      <NbOfTxs>${count}</NbOfTxs>
      <CtrlSum>${sepaAmount(total)}</CtrlSum>
      <InitgPty>
        <Nm>${debtor}</Nm>
      </InitgPty>
    </GrpHdr>
    <PmtInf>
      <PmtInfId>${id}</PmtInfId>
      <PmtMtd>TRF</PmtMtd>
      <BtchBookg>true</BtchBookg>
      <NbOfTxs>${count}</NbOfTxs>
      <CtrlSum>${sepaAmount(total)}</CtrlSum>
      <PmtTpInf>
        <SvcLvl>
          <Cd>SEPA</Cd>
        </SvcLvl>
      </PmtTpInf>
      <ReqdExctnDt>${input.executionDate}</ReqdExctnDt>
      <Dbtr>
        <Nm>${debtor}</Nm>
      </Dbtr>
      <DbtrAcct>
        <Id>
          <IBAN>${xml(compact(input.debtor.iban))}</IBAN>
        </Id>
      </DbtrAcct>
      <DbtrAgt>
        <FinInstnId>
${bic ? `          <BIC>${xml(bic)}</BIC>` : "          <Othr>\n            <Id>NOTPROVIDED</Id>\n          </Othr>"}
        </FinInstnId>
      </DbtrAgt>
      <ChrgBr>SLEV</ChrgBr>
${tx}
    </PmtInf>
  </CstmrCdtTrfInitn>
</Document>
`;
}
