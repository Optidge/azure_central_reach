// The HubSpot Case (Deal) properties the client worker asks for (BUILD-PLAN row P.1).
// Moved here from src/workflows/clientSyncWorkflow.mjs so the mapper rows of Stage 4 change this
// file and not the workflow. The worker requests all four lists together.
//
//   mapped       read by the mappers (buildClientPayload.mjs, buildClientMetadata.mjs)
//   signalOnly   change signals no mapper reads
//   mustTrigger  a HubSpot workflow must trigger on these although no mapper reads them
//   system       gate, status, link and ID properties. The integration writes most of them
//                (BR13), so a HubSpot workflow must not trigger on them.
//
// `npm run check:triggers` (row 3.10) reads mapped, signalOnly and mustTrigger.
// The CR ID property (client_id_number) and the record gate property come from configuration;
// the workflow adds them to the request.
import { CASE_CREATE_REACHED_PROPERTY, TEST_RECORD_PROPERTY } from "../../constants/hubspot.mjs";
import { CARE_COORDINATOR_OWNER_PROPERTY } from "../shared/careCoordinator.mjs";
import { REFERRING_PROVIDER_MEDICAID_ID_STATE_PROPERTY } from "./buildClientMetadata.mjs";

export const CASE_PROPERTIES = Object.freeze({
  mapped: Object.freeze([
    // Core fields (buildClientPayload.mjs): C2 to C4, C6 to C8
    "phi_first_name__cloned_",
    "phi_last_name",
    "phi_date_of_birth",
    "phi_gender",
    "email",
    "phone",
    "street_address",
    "home_apt",
    "location_city",
    "stateregion",
    "postal_code",
    "guardian_first_name",
    "guardian_last_name",
    // Labels (buildClientMetadata.mjs): CL1 to CL4. specific_home_location also chooses the
    // service address (C24, C25); location is also the state when stateregion is blank (item 5).
    "location",
    "specific_home_location",
    "case_status",
    "staffing_status",
    // 12/04 stage labels (caseStageLabels.mjs): the current stage chooses the stage labels. Not
    // hashed itself; the labels it chooses are, so a stage change that changes them is an update.
    "dealstage",
    // Metadata fields (buildClientMetadata.mjs)
    "allergies",
    "allergies__yes__explain",
    "maladaptive_behaviors__parentguardian",
    "does_your_child_have_any_other_comorbid_diagnoses_",
    "severity_level_clinical",
    "important_information",
    "ongoing_central_reach_provider_supplier",
    "work_schedule_details",
    "btrbt_work_schedule_2_details",
    "finalized_client_service_hours_post_assessment",
    // C20, row 4.6 (owner's decision 2026-11-21): Total Assigned Hours is the sum of the two hours.
    "hours_bt_work_schedule_1",
    "bt_rbt_2_work_schedule",
    "primary_bt_2__record_id__for_automation",
    "initial_auth_tracks",
    "n97153_approved_assessment_hours_auth_req",
    "ia_hours_from_the_ia",
    "ongoing_auth_period_start_date",
    "ongoing_autrh_period_end_date",
    // C24 (item 5): the Other Location parts. Child's House and More Than One Location use the
    // core address parts above; full_home_address is not read.
    "service__street_address",
    "service__apt",
    "service__city",
    "service__stateregion_2",
    "service__postal_code",
    "service_address__other",
    "n1_what_type_of_insurance",
    "physician_name",
    "npi_number",
    "physician_name__commercial",
    "npi_number__commercial",
    "referring_provider_medicaid_id",
    // 12/04 Danny: the state of the Medicaid ID above, sent with it to field 141233.
    REFERRING_PROVIDER_MEDICAID_ID_STATE_PROPERTY,
    "phi_diagnosis",
    "diagnosis_other",
    "most_recent_asd_diagnosis_date_1",
    "most_recent_asd_diagnosis_date_medicaid",
    "policy_holder_name",
    "phi__policy_holder_dob",
    "insurance_primary",
    "insurance_1__other__summary",
    "insurance_id_1",
    "insurance_2",
    "insurance_2__other__summary",
    "insurance_id_2",
    "referral_source",
    // C36 (item 2): the "Referral - Other" text, sent when referral_source is Other.
    "referral_other",
    // C10 (O-17, Q-054 Zeke 2026-12-02): the Care Coordinator is the Case owner, read through
    // the owners API. The workflow-set coordinator properties are no longer read.
    CARE_COORDINATOR_OWNER_PROPERTY
  ]),
  // The guide's five staffing-name signals: a HubSpot workflow cannot trigger on an association,
  // so it triggers on the name property that changes with it. No mapper reads them and they are
  // not hashed: the staff names sent to CentralReach come from the associations (row 4.14).
  // dealstage moved to mapped on 12/04 (stage labels).
  signalOnly: Object.freeze([
    "supervising_bcba_name",
    "ia_bcba_name",
    "reassessment_bcba_name",
    "current_primary_bt",
    "current_primary_bt_2"
  ]),
  // The create workflow enrols on dealstage (12/22: Intake Complete), which is mapped above.
  mustTrigger: Object.freeze([]),
  system: Object.freeze([
    "hs_object_id",
    CASE_CREATE_REACHED_PROPERTY,
    "hs_lastmodifieddate",
    TEST_RECORD_PROPERTY,
    "integration_last_write",
    "updated_by_integration",
    "last_sync_hash",
    "last_sync_at",
    "last_sync_status",
    "last_sync_error",
    "central_reach_link_to_client"
  ])
});

// Every Case property the worker asks HubSpot for, before the configured CR ID and gate
// properties are added.
export function caseRequestProperties() {
  return [
    ...CASE_PROPERTIES.mapped,
    ...CASE_PROPERTIES.signalOnly,
    ...CASE_PROPERTIES.mustTrigger,
    ...CASE_PROPERTIES.system
  ];
}
