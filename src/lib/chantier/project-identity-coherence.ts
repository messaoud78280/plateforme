/**
 * Diagnostic de cohérence identité chantier — lecture seule (Phase 5 / 7).
 * Ne corrige rien. Classe INFORMATION / À COMPLÉTER / À VÉRIFIER / BLOQUANT.
 */
import type {
  IdentityCoherenceIssue,
  IdentityCoherenceSeverity,
} from "@/lib/chantier/project-identity";
import { CLIENT_A_RENSEIGNER } from "@/lib/chantier/commercial-client";
import { detectBuildingTypology } from "@/lib/chantier/orphan-visit-matching";

function norm(s: string | null | undefined): string {
  return (s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function issue(
  partial: Omit<IdentityCoherenceIssue, "severity"> & {
    severity: IdentityCoherenceSeverity;
  },
): IdentityCoherenceIssue {
  return partial;
}

export type CoherenceDiagnosticInput = {
  projectId: string;
  clientLabel: string | null;
  responsibleLabel: string | null;
  siteAddress: string | null;
  siteCity: string | null;
  visit: {
    id: string;
    clientName: string | null;
    siteAddress: string | null;
    projectId: string | null;
  } | null;
  linkedVisitCount: number;
  orphanSuggestionsCount: number;
  quote: {
    id: string;
    status: string;
    clientNameSnapshot: string | null;
    siteAddressSnapshot: string | null;
    validUntil: string | null;
    projectId: string | null;
  } | null;
  ambiguousQuotes: boolean;
  followUp: {
    id: string;
    title?: string | null;
    prepSchedulePlanId: string | null;
    clientName: string | null;
  } | null;
  followUpPlanIsCurrent: boolean | null;
  /** Titre / objet du chantier pour détecter une fiche de suivi hors sujet. */
  projectTitle?: string | null;
  studyVersion: number | null;
  planStudyVersionAtGeneration: number | null;
};

export function diagnoseProjectIdentityCoherence(
  input: CoherenceDiagnosticInput,
): IdentityCoherenceIssue[] {
  const out: IdentityCoherenceIssue[] = [];

  if (!input.clientLabel?.trim()) {
    out.push(
      issue({
        id: "client-missing",
        severity: "A_COMPLETER",
        code: "CLIENT_MISSING",
        title: CLIENT_A_RENSEIGNER,
        explanation:
          "Aucun client commercial n’est explicitement lié à ce chantier (Project.clientExternalOrgId). L’entreprise utilisatrice, le créateur ou le compte portail ne remplacent pas le client.",
        field: "client",
        sources: [{ label: "Chantier", value: null }],
        consequence: "Les devis et relances risquent d’être adressés au mauvais destinataire.",
        resolutionAction:
          "Lier un client commercial existant (ExternalOrganization) ou en créer un, puis confirmer le rattachement.",
        blocksAction: "quote_send",
      }),
    );
  }

  if (!input.responsibleLabel?.trim()) {
    out.push(
      issue({
        id: "responsible-missing",
        severity: "A_COMPLETER",
        code: "RESPONSIBLE_MISSING",
        title: "Responsable manquant",
        explanation: "Aucun responsable principal n’est affecté à ce dossier.",
        field: "responsable",
        sources: [{ label: "Chantier", value: null }],
        consequence: "Les alertes et prochaines actions restent sans propriétaire clair.",
        resolutionAction: "Affecter un responsable interne sur la fiche chantier.",
        blocksAction: null,
      }),
    );
  }

  if (!input.siteAddress?.trim() && !input.siteCity?.trim()) {
    out.push(
      issue({
        id: "address-missing",
        severity: "A_COMPLETER",
        code: "SITE_ADDRESS_MISSING",
        title: "Adresse d’intervention absente",
        explanation: "Le lieu des travaux n’est pas renseigné sur le chantier.",
        field: "siteAddress",
        sources: [{ label: "Chantier", value: null }],
        consequence: "Livraisons, accès et devis peuvent diverger.",
        resolutionAction: "Compléter l’adresse d’intervention.",
        blocksAction: null,
      }),
    );
  }

  if (!input.visit && input.linkedVisitCount === 0) {
    out.push(
      issue({
        id: "visit-unlinked",
        severity: input.orphanSuggestionsCount > 0 ? "A_VERIFIER" : "INFORMATION",
        code: "VISIT_UNLINKED",
        title: "Visite non rattachée",
        explanation:
          input.orphanSuggestionsCount > 0
            ? "Aucune visite n’est liée à ce chantier, mais des visites orphelines pourraient correspondre."
            : "Aucune visite n’est encore associée à ce chantier.",
        field: "visit",
        sources: [
          { label: "Chantier", value: input.projectId },
          {
            label: "Suggestions orphelines",
            value: String(input.orphanSuggestionsCount),
          },
        ],
        consequence: "Le relevé terrain n’alimente pas encore le dossier.",
        resolutionAction:
          input.orphanSuggestionsCount > 0
            ? "Ouvrir Identité du chantier → rattacher une visite proposée, ou créer une visite."
            : "Planifier une visite ou créer le dossier depuis une visite existante.",
        blocksAction: null,
      }),
    );
  }

  if (input.linkedVisitCount > 1 && !input.visit) {
    out.push(
      issue({
        id: "visit-ambiguous",
        severity: "A_VERIFIER",
        code: "VISIT_AMBIGUOUS",
        title: "Plusieurs visites sans référence claire",
        explanation:
          "Plusieurs visites sont liées, sans visite de référence unique sélectionnée.",
        field: "visit",
        sources: [
          { label: "Visites liées", value: String(input.linkedVisitCount) },
        ],
        consequence: "Le mauvais relevé peut servir de base au métré ou au devis.",
        resolutionAction: "Désigner explicitement la visite de référence du chantier.",
        blocksAction: "takeoff_from_visit",
      }),
    );
  }

  if (input.ambiguousQuotes) {
    out.push(
      issue({
        id: "quote-ambiguous",
        severity: "A_VERIFIER",
        code: "QUOTE_AMBIGUOUS",
        title: "Plusieurs devis sans devis de référence",
        explanation:
          "Plusieurs devis actifs existent sans lot ou référence de devis clairement sélectionnée.",
        field: "quote",
        sources: [{ label: "Devis", value: "plusieurs" }],
        consequence: "Montants et statuts affichés peuvent concerner le mauvais devis.",
        resolutionAction: "Choisir le devis de référence (ou le lot) avant d’émettre / synchroniser.",
        blocksAction: "quote_send",
      }),
    );
  }

  if (input.visit && input.clientLabel) {
    const visitClient = norm(input.visit.clientName);
    const projectClient = norm(input.clientLabel);
    if (
      visitClient &&
      projectClient &&
      !visitClient.includes(projectClient) &&
      !projectClient.includes(visitClient)
    ) {
      out.push(
        issue({
          id: "client-visit-divergence",
          severity: "A_VERIFIER",
          code: "CLIENT_VISIT_DIVERGENCE",
          title: "Client visite ≠ client chantier",
          explanation:
            "Le client indiqué sur la visite est différent de celui du chantier. Cela peut être légitime (donneur d’ordre / contact).",
          field: "client",
          sources: [
            { label: "Chantier", value: input.clientLabel, sourceId: input.projectId },
            {
              label: "Visite",
              value: input.visit.clientName,
              sourceId: input.visit.id,
            },
          ],
          consequence: "Risque d’envoyer le devis au mauvais destinataire.",
          resolutionAction:
            "Vérifier le destinataire avant l’envoi. Conservez les deux rôles s’ils sont distincts.",
          blocksAction: "quote_send",
        }),
      );
    }
  }

  if (input.quote?.clientNameSnapshot && input.clientLabel) {
    const quoteClient = norm(input.quote.clientNameSnapshot);
    const projectClient = norm(input.clientLabel);
    if (
      quoteClient &&
      projectClient &&
      !quoteClient.includes(projectClient) &&
      !projectClient.includes(quoteClient)
    ) {
      const protectedQuote = ["SENT", "VIEWED", "ACCEPTED"].includes(
        input.quote.status,
      );
      out.push(
        issue({
          id: "client-quote-divergence",
          severity: protectedQuote ? "BLOQUANT" : "A_VERIFIER",
          code: "CLIENT_QUOTE_DIVERGENCE",
          title: "Client devis ≠ client chantier",
          explanation:
            "Le client indiqué sur le devis est différent de celui de la visite / du chantier.",
          field: "client",
          sources: [
            { label: "Chantier", value: input.clientLabel },
            {
              label: "Devis",
              value: input.quote.clientNameSnapshot,
              sourceId: input.quote.id,
            },
          ],
          consequence: protectedQuote
            ? "Les coordonnées du devis émis ou accepté sont figées — ne pas les écraser."
            : "Vérifiez le destinataire avant l’envoi.",
          resolutionAction: protectedQuote
            ? "Créer un avenant ou un nouveau devis si le destinataire doit changer. Conserver l’historique."
            : "Aligner le destinataire du devis ou documenter la différence (payeur / donneur d’ordre).",
          blocksAction: protectedQuote ? "quote_identity_overwrite" : "quote_send",
        }),
      );
    }
  }

  if (input.visit?.siteAddress && input.siteAddress) {
    const a = norm(input.visit.siteAddress);
    const b = norm(input.siteAddress);
    if (a && b && !a.includes(b.slice(0, 12)) && !b.includes(a.slice(0, 12))) {
      out.push(
        issue({
          id: "address-visit-divergence",
          severity: "A_VERIFIER",
          code: "ADDRESS_VISIT_DIVERGENCE",
          title: "Adresse visite ≠ adresse chantier",
          explanation:
            "L’adresse de la visite diffère de l’adresse d’intervention du chantier.",
          field: "siteAddress",
          sources: [
            { label: "Chantier", value: input.siteAddress },
            { label: "Visite", value: input.visit.siteAddress, sourceId: input.visit.id },
          ],
          consequence: "Livraisons ou accès peuvent viser le mauvais site.",
          resolutionAction:
            "Confirmer l’adresse d’intervention. Une adresse de facturation distincte reste autorisée.",
          blocksAction: null,
        }),
      );
    }
  }

  if (input.quote && input.quote.projectId && input.quote.projectId !== input.projectId) {
    out.push(
      issue({
        id: "quote-foreign-project",
        severity: "BLOQUANT",
        code: "DOCUMENT_FOREIGN_PROJECT",
        title: "Devis rattaché à un autre chantier",
        explanation: "Le devis de référence pointe vers un autre dossier.",
        field: "quote",
        sources: [
          { label: "Chantier ouvert", value: input.projectId },
          { label: "Devis", value: input.quote.projectId, sourceId: input.quote.id },
        ],
        consequence: "Toute modification pourrait contaminer un autre chantier.",
        resolutionAction: "Ne pas utiliser ce devis ici. Choisir un devis du chantier ouvert.",
        blocksAction: "quote_edit",
      }),
    );
  }

  if (input.quote?.validUntil) {
    const until = new Date(input.quote.validUntil);
    if (!Number.isNaN(until.getTime()) && until.getTime() < Date.now()) {
      out.push(
        issue({
          id: "quote-expired",
          severity: "A_VERIFIER",
          code: "QUOTE_EXPIRED",
          title: "Devis arrivé à expiration",
          explanation: "La date de validité du devis de référence est dépassée.",
          field: "validUntil",
          sources: [
            {
              label: "Devis",
              value: input.quote.validUntil,
              sourceId: input.quote.id,
            },
          ],
          consequence: "L’offre n’est plus commercialement fiable sans reconduction.",
          resolutionAction: "Prolonger la validité, renvoyer un devis à jour, ou archiver.",
          blocksAction: "quote_accept",
        }),
      );
    }
  }

  if (
    input.followUp?.prepSchedulePlanId &&
    input.followUpPlanIsCurrent === false
  ) {
    out.push(
      issue({
        id: "followup-stale-plan",
        severity: "A_VERIFIER",
        code: "FOLLOW_UP_STALE_PLAN",
        title: "Suivi lié à un planning obsolète",
        explanation:
          "La fiche de suivi référence une révision de planning qui n’est plus active.",
        field: "followUp",
        sources: [
          {
            label: "Fiche suivi",
            value: input.followUp.id,
            sourceId: input.followUp.id,
          },
          {
            label: "Planning lié",
            value: input.followUp.prepSchedulePlanId,
          },
        ],
        consequence: "L’avancement peut être suivi sur une mauvaise révision.",
        resolutionAction:
          "Rattacher la fiche à la révision active, ou confirmer que l’ancienne révision reste volontaire.",
        blocksAction: "follow_up_progress",
      }),
    );
  }

  if (input.followUp?.title && input.projectTitle) {
    const projectType = detectBuildingTypology(input.projectTitle);
    const followType = detectBuildingTypology(input.followUp.title);
    if (
      projectType !== "UNKNOWN" &&
      followType !== "UNKNOWN" &&
      projectType !== followType
    ) {
      out.push(
        issue({
          id: "followup-title-mismatch",
          severity: "A_VERIFIER",
          code: "FOLLOW_UP_TITLE_TYPOLOGY_MISMATCH",
          title: "Fiche de suivi hors typologie du chantier",
          explanation:
            "L’intitulé de la fiche de suivi décrit un type de bien différent du chantier ouvert. La fiche est bien liée par projectId — vérifier s’il s’agit d’un intitulé historique erroné.",
          field: "followUp",
          sources: [
            {
              label: "Fiche suivi",
              value: input.followUp.title,
              sourceId: input.followUp.id,
            },
            { label: "Chantier", value: input.projectTitle },
          ],
          consequence:
            "Indicateurs et lecture conducteur peuvent mélanger deux opérations distinctes.",
          resolutionAction:
            "Corriger l’intitulé de la fiche ou confirmer volontairement le lien après contrôle humain. Aucun déplacement automatique.",
          blocksAction: null,
        }),
      );
    }
  }

  if (
    input.studyVersion != null &&
    input.planStudyVersionAtGeneration != null &&
    input.planStudyVersionAtGeneration < input.studyVersion
  ) {
    out.push(
      issue({
        id: "plan-stale-study",
        severity: "INFORMATION",
        code: "PLAN_STALE_STUDY_VERSION",
        title: "Planning généré sur une ancienne version du métré",
        explanation:
          "Le planning actif a été produit à partir d’une version antérieure du métré.",
        field: "plan",
        sources: [
          { label: "Version métré actuelle", value: String(input.studyVersion) },
          {
            label: "Version à la génération",
            value: String(input.planStudyVersionAtGeneration),
          },
        ],
        consequence: "Des quantités ou tâches peuvent être désalignées.",
        resolutionAction: "Vérifier le planning et le régénérer si nécessaire (avec preview).",
        blocksAction: null,
      }),
    );
  }

  return out;
}
