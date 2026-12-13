# BeWork | Matrice de propagation des modifications

Phase 3 — 13 décembre 2026.

Légende comportements : **A** recalcul auto · **B** proposition + confirmation · **C** alerte désync · **D** nouvelle version · **E** avenant · **F** conservation historique · **G** aucune.

États : **Avant acceptation** · **Après acceptation** · **Après BC** · **Après démarrage** · **Après facturation**.

---

## 1. Modifications d’identité

| Modification | Avant accept. | Après accept. | Après BC | Après démarrage | Après facture |
|---|---|---|---|---|---|
| Client de référence | B | C + F snapshots émis | C | C | F |
| Adresse intervention | B | C + F | C livraison | C | F |
| Adresse facturation | B | E ou F | G | G | F |
| Responsable CDT / commercial | B | B | B | B | B |
| Contact sur place | B | B | B | B | G |

**Règle** : jamais **A** silencieux sur l’identité. Documents émis = **F**.

---

## 2. Modifications techniques / quantités

| Modification | Avant accept. | Après accept. | Après BC | Après démarrage | Après facture |
|---|---|---|---|---|---|
| Dimensions / paramètres | A calcul métré + B devis/planning/supply | C + B révision ; accepté en F puis E si commercial | C besoin/BC | C exécution | C + E/situation |
| Quantité poste | Idem | C+B ; pas d’écrasement accepté | C besoin net | C avancement | C reste à facturer |
| Ajout ouvrage | B lignes liées | E si marché figé | B besoin | B tâche | E |
| Suppression ouvrage | B si non engagé | E/C + F | C si commandé | C si commencé | F (+ avoir) |
| Rendement / durée | B planning | D révision planning | C dates besoin | C | G |
| Équipe / effectif | B charge | B | G | B | G |

Règle parcours #3 : devis accepté conserve l’ancienne quantité ; les dépendances **signalent** l’écart ; seule révision/avenant propage.

---

## 3. Modifications économiques

| Modification | Avant accept. | Après accept. | Après BC | Après démarrage | Après facture |
|---|---|---|---|---|---|
| Prix d’achat (offre) | A/B coûts & marge | C rentabilité prévisionnelle | A/C engagé | C réel | C résultat |
| Prix de vente ligne | A totaux | **E** (jamais silent) | G | G | E/avoir |
| Marge cible | A | E | G | C | C |
| Assimiler vente = coût | **Interdit** | **Interdit** | **Interdit** | **Interdit** | **Interdit** |
| Budget initial | N/A | **F** figé (`ProjectBudget`) | F | F | F |

Preuve : `unitCostHt` ≠ `unitSellHt` ; commentaire schéma budget non recalculé depuis biblio.

---

## 4. Planning / supply / terrain

| Modification | Avant accept. | Après accept. | Après BC | Après démarrage | Après facture |
|---|---|---|---|---|---|
| Date démarrage | A/B deps ; B `neededAt` | D révision | C délais commande | B replanif | G |
| Révision planning | D | D | C | D actuel≠initial | G |
| Indispo fournisseur | B autre offre | B | B/C | C | C |
| Retard livraison | C | C | C réception | C | C |
| Qty réellement exécutée | G | G | G | B + C vs métré | B situation |
| Travaux supplémentaires | B | **E** | B supply | B tâches | E |

---

## 5. Chaîne économique BTP — calculs existants

| Notion | Existant | Où / limite |
|---|---|---|
| Quantitatif | Oui | Métré computed/validated |
| Sous-détail | Partiel | compositionSnapshotJson |
| Fournitures | Oui | Supply / catalog ; alertes dates faibles |
| MO / matériel / engins | Partiel | resources + JSON tâches |
| Transport / évacuation | Faible | Selon postes |
| Sous-traitance | Partiel | CommercialSubcontract |
| Déboursé sec | Partiel | Σ coûts lignes ; frais chantier/généraux incomplets |
| Prix de revient | Partiel | Incomplet hors devis |
| Marge / vente | Oui | sell − cost au devis |
| Budget prévisionnel | Oui si accepté | ProjectBudget |
| Engagé / réel | Partiel | PO / factures fournisseurs |
| Reste facturer / encaisser | Partiel | UI finance |
| Résultat à terminaison | Faible | À construire (P4.2) |

---

## 6. Nouveau chantier vierge

**Conserver** : parcours, règles calcul, modèles docs, paramètres org, bibliothèques, rendements validés, contrôles, sync, prompts génériques.

**Ne jamais reprendre auto** : visites, photos, études, devis, plans, besoins, BC, follow-ups, budgets, factures, IDs/fingerprints d’un autre `projectId`, clients/adresses du dossier précédent.

**Scénarios tests** : terrassement · élec · VRD · TCE · 2 chantiers même client · 2 chantiers même adresse · modif post-acceptation · modif post-BC · réception avec réserves.

---

## 7. Priorités liées

| Manque dominant | Priorité |
|---|---|
| B/C identité | P0.2 |
| C+B Δ quantités post-acceptation | P1.6 |
| C dates supply | P1.3 / P2.2 |
| D planning UI cohérente | P1.2 |
| E avenants liés | renforcer |
| F documents émis | préserver |
