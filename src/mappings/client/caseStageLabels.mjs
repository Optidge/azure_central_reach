// Case stage labels: which CentralReach client labels the Case's current stage (`dealstage`) calls
// for.
//
// PROPOSED RULE SET, NOT CONFIRMED BY THE CLIENT. Built on Zeke's word (2026-12-04: "I want these
// built in the code for now and will update once anything else is confirmed") from the
// recommendation in the 12/04 label study. Still open with United Care (Sara): Q-060 (is the old
// sub-label removed on a stage change; main label plus sub-label), Q-064 (main plus sub-label;
// Paused in place of Active Client or both), Q-035 (Discharged in place of In-Active Client or
// both). Change this file when they answer.
//
// The rule:
//   1. Stateless: the labels come from the current stage only. On every sync the whole stage-label
//      group is set to what the stage calls for: the group's other labels are removed (they are
//      in the Case's managed list), the called-for ones are added. Moving back, skipping a stage
//      and reactivating need no special case.
//   2. The main label (Active Client / In-Active Client) still comes from `case_status`, in
//      buildClientMetadata.mjs, except on the two stages of rule 7. This file never sends it;
//      it only names the `case_status` a rule-7 stage forces (mainCaseStatus).
//   3. A stage in the table below sends its labels with the main label: the IA stages also send
//      Active Client IA; the four Ongoing child stages also send Ongoing (the middle level).
//   4. A stage not in the table (no workbook label yet, e.g. Restaffing-BT to be Replaced) sends
//      no stage label, so every stage-group label is removed. Adding a stage is one line below.
//   5. The four Cleanup stages (CASE_EXCLUDED_STAGE_IDS) are skipped before any mapping, as before.
//   6. A blank `case_status` (missing, empty, whitespace; Zeke 12/04): neither the main labels
//      (Active Client, In-Active Client) nor the 15-ID stage-label group are managed in that sync.
//      None of them is sent and none is removed: a label of either the client already holds (put
//      there by staff or an earlier sync) stays, so a stage label never loses its main label. The
//      warning case_status_blank_stage_labels_skipped is logged. Both are managed again from the
//      first sync with `case_status` set (buildClientMetadata.mjs builds the managed list).
//   7. Paused and Discharged (Zeke 12/04: "do what Sara asked in the the meta data sheet"; Sara's
//      workbook rows CL-24 and CL-22 put both under In-Active Client, and the Requirements Doc
//      says a paused or discharged client has Active Client removed): on these two stages the
//      main label is In-Active Client, whatever `case_status` says (Warm or Cold), so Active
//      Client is removed. A Warm `case_status` still logs case_status_stage_mismatch, so the
//      disagreement stays visible; it no longer changes the labels. Rule 6 comes first: with a
//      blank `case_status`, nothing is managed on these two stages either.
//
// Stage IDs: Client Pipeline, production 50317927 (read 2026-12-04); the sandbox has the same IDs
// (11/25 review).
import { CENTRAL_REACH_CLIENT_STAGE_LABELS as L } from "../../constants/centralReach.mjs";

const WARM = "Warm";
const COLD = "Cold";

// stage ID → { caseStatus: the `case_status` the stage's labels sit under (Warm = under Active
// Client, Cold = under In-Active Client), labelIds: the stage labels the Case holds in it }.
export const CASE_STAGE_LABELS = Object.freeze({
  // Active Client IA + the IA stage label (CL-06 to CL-11)
  "1213681739": { caseStatus: WARM, labelIds: [L.ACTIVE_CLIENT_IA, L.INITIAL_ASSESSMENT] }, // Initial Assessment
  "1348616086": { caseStatus: WARM, labelIds: [L.ACTIVE_CLIENT_IA, L.PENDING_IA_AUTH] }, // Pending IA Auth
  "1216864594": { caseStatus: WARM, labelIds: [L.ACTIVE_CLIENT_IA, L.IA_IN_PROCESS] }, // IA - in Process
  "1348616087": { caseStatus: WARM, labelIds: [L.ACTIVE_CLIENT_IA, L.PENDING_ONGOING_AUTH] }, // Pending Ongoing Auth
  "1263094171": { caseStatus: WARM, labelIds: [L.ACTIVE_CLIENT_IA, L.IA_COMPLETE] }, // IA Complete
  // Under Active Client (CL-13 to CL-15)
  "1136629068": { caseStatus: WARM, labelIds: [L.SERVICE_READY] }, // Service Ready
  "1341412154": { caseStatus: WARM, labelIds: [L.RESTAFFING_PAUSED_NO_BT] }, // Restaffing- Paused-No BT
  "1310034488": { caseStatus: WARM, labelIds: [L.ONGOING] }, // Ongoing
  // Ongoing + its child label (CL-16 to CL-19)
  "1278121498": { caseStatus: WARM, labelIds: [L.ONGOING, L.FIRST_THREE_DAYS] }, // First Three Days
  "1341412767": { caseStatus: WARM, labelIds: [L.ONGOING, L.ONGOING_2ND_BT_NEEDED] }, // Ongoing-2nd BT Needed
  "1350979584": { caseStatus: WARM, labelIds: [L.ONGOING, L.RESTAFFING_BCBA_NEEDED] }, // Restaffing-BCBA Needed
  "1348616088": { caseStatus: WARM, labelIds: [L.ONGOING, L.REASSESSMENT] }, // Reassessment
  // Under In-Active Client (CL-24, CL-22)
  // forcesMainLabel (rule 7): the stage, not case_status, chooses the main label.
  "1344955718": { caseStatus: COLD, labelIds: [L.PAUSED], forcesMainLabel: true }, // Paused
  "1315313037": { caseStatus: COLD, labelIds: [L.DISCHARGED], forcesMainLabel: true } // Discharged
});

// Every label this feature manages: the union of the table. Only these (and the other labels
// already in the Case's managed list) can ever be removed; any other label is kept.
export const CASE_STAGE_LABEL_GROUP_IDS = Object.freeze([
  ...new Set(Object.values(CASE_STAGE_LABELS).flatMap((row) => row.labelIds))
]);

export const CASE_STATUS_STAGE_MISMATCH = "case_status_stage_mismatch";
export const CASE_STATUS_BLANK_STAGE_LABELS_SKIPPED = "case_status_blank_stage_labels_skipped";

// The stage labels a Case in `stageId` holds, and a warning when `case_status` does not match the
// main label the stage's labels sit under. The warning never changes the labels: `case_status`
// keeps choosing the main label and the stage labels are still sent, except on a rule-7 stage,
// where mainCaseStatus names the `case_status` whose main label the caller sends instead. The
// warning carries the expected status only, never a personal value.
// manageGroup: false when `case_status` is blank (rule 6): the caller leaves the main labels and
// the stage-label group out of the managed list, so none of them is added or removed in that sync.
export function stageLabelsFor(stageId, caseStatus) {
  const status = String(caseStatus ?? "").trim();
  if (!status) {
    return {
      manageGroup: false,
      labelIds: [],
      warning: {
        code: CASE_STATUS_BLANK_STAGE_LABELS_SKIPPED,
        property: "case_status",
        status: "blank",
        message: "case_status is blank; the Case main and stage labels are neither sent nor removed until it is set."
      }
    };
  }
  const row = CASE_STAGE_LABELS[String(stageId ?? "").trim()];
  if (!row) {
    return { manageGroup: true, labelIds: [], warning: null };
  }
  const warning =
    status === row.caseStatus
      ? null
      : {
          code: CASE_STATUS_STAGE_MISMATCH,
          property: "case_status",
          status: `expected_${row.caseStatus}`,
          message: row.forcesMainLabel
            ? "case_status does not match the Case stage; the main label follows the stage."
            : "case_status does not match the Case stage; the main label follows case_status."
        };
  return {
    manageGroup: true,
    labelIds: [...row.labelIds],
    warning,
    ...(row.forcesMainLabel ? { mainCaseStatus: row.caseStatus } : {})
  };
}
