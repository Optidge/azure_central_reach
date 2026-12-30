import {
  CENTRAL_REACH_EMPLOYEE_LABELS,
  CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS
} from "../../constants/centralReach.mjs";
import { HUBSPOT_EMPLOYEE_TYPES } from "../../constants/hubspot.mjs";
import { readTextDate } from "../../lib/dates.mjs";
import {
  createValueReader,
  readEmail,
  readGender,
  readPhone,
  readStateCode
} from "../../lib/fieldFormats.mjs";
import { workdayIdIsValid } from "../../lib/syncDecisions.mjs";
import { careCoordinatorValue } from "../shared/careCoordinator.mjs";
import { isUnmappedValue, unmappedLabelValueWarning } from "../shared/unmappedLabelValue.mjs";

// The employee side accepts m / f as well as male / female (kept from before F-1).
const GENDER_OPTIONS = Object.freeze({ allowInitials: true });

function trimOrNull(value) {
  const stringValue = String(value ?? "").trim();
  return stringValue || null;
}

// 12/04 Zeke (D-2026-12-04-26/-27, Q-070 open with Danny): a create always sends the HubSpot
// record ID (hs_object_id) as the CentralReach External System ID, whether or not workday_id is
// filled; workday_id goes to the Workday ID metadata field (148668) instead. An update never sets
// or changes an External System ID (buildEmployeePayloadForContactId in centralReachClient.mjs).
// If Sara confirms that the Workday ID is the External System ID: the app setting
// EMPLOYEE_EXTERNAL_SYSTEM_ID = workday_id (src/lib/config.mjs) sends a valid Workday ID instead; a
// blank or invalid one still sends the record ID. The worker's lookups cover both IDs either way.
export function externalSystemIdForCreate(recordId, { workdayId = null, config = null } = {}) {
  if (config?.features?.workdayIdIsExternalSystemId === true && workdayIdIsValid(workdayId)) {
    return String(workdayId).trim();
  }
  return String(recordId ?? "").trim();
}

// 12/04 Zeke: workday_id (BCBA and BT/RBT) goes to CentralReach employee metadata 148668 "Workday
// ID" on create and on update, as soon as it is filled. A blank workday_id sends nothing and never
// clears the field: 148668 is named in keepFieldIds, so the worker leaves it out (not sent, not
// cleared, saved hash kept). Zeke 12/28 ("Yes, only send 7
// digits starting with 1 or 2"): any other filled value may be a Social Security number, so it is
// treated as a blank one and raises the warning workday_id_unexpected_format, never the value.
function addWorkdayIdField({ properties, metadataValues, keepFieldIds, warnings }) {
  const workdayId = trimOrNull(properties?.workday_id);
  if (workdayId === null) {
    keepFieldIds.push(CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.WORKDAY_ID);
    return;
  }
  if (!workdayIdIsValid(workdayId)) {
    keepFieldIds.push(CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.WORKDAY_ID);
    warnings.push({
      code: "workday_id_unexpected_format",
      message: "workday_id is not 7 digits starting with 1 or 2; it is not sent."
    });
    return;
  }
  metadataValues[CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.WORKDAY_ID] = workdayId;
}

// The HubSpot property each employee type reads its date of birth from: `dob` (owner 12/29), a text
// property on both. `readTextDate` converts the typed forms to YYYY-MM-DD, the format sent to
// CentralReach `dateOfBirth`. `date_of_birth` is no longer read. Blank or unreadable on a create: the
// placeholder date when EMPLOYEE_PLACEHOLDER_DATE_OF_BIRTH is set (createEmployee), else an error.
export const EMPLOYEE_DATE_OF_BIRTH_PROPERTY = "dob";

// B4, 12/02 Zeke (Q-058, replaces decision 49): the BCBA CentralReach primaryEmail is the BCBA
// record's `ucaba_email_address`, not `email` ("fill in both ucaba_email_address and email; the
// integration reads ucaba_email_address").
// Zeke 12/14 (reverses Q-058's "no fallback to email"; "(b) Create early with email"; "The email
// needs to be valid."): on a create, and on a placeholder this integration created and still holds
// Inactive (allowEmailFallback, decided by the worker), the primary email is the record's `email`
// while `ucaba_email_address` is not a valid email, so a BCBA can be created before it has its
// United Care email (it is created Inactive, src/lib/placeholderActivation.mjs). A filled but
// malformed `ucaba_email_address` is then noted as unreadable (a code, never the value) and not
// sent. Every other BCBA (linked and not a placeholder, or already Active) reads
// `ucaba_email_address` only, as under Q-058: a blank one keeps CentralReach's email (decision 47).
// Both blank: the missing field named is `ucaba_email_address`, as before. Every email is sent
// trimmed and lower-cased (readEmail).
// Zeke 12/19 (INA-B4): the mapped email is sent on a create only. An update sends back the email
// CentralReach holds (its PUT cannot change it; buildEmployeePayloadForContactId) and compares the
// mapped one with it, for the change hash and the "differs" warning.
export const BCBA_PRIMARY_EMAIL_PROPERTY = "ucaba_email_address";
export const BCBA_FALLBACK_EMAIL_PROPERTY = "email";

// The HubSpot property the BCBA primary email is read from on this run (Zeke 12/14).
export function bcbaPrimaryEmailProperty(properties, { allowEmailFallback = false } = {}) {
  if (!allowEmailFallback || readEmail(properties?.[BCBA_PRIMARY_EMAIL_PROPERTY]).status === "value") {
    return BCBA_PRIMARY_EMAIL_PROPERTY;
  }
  const fallbackFilled = String(properties?.[BCBA_FALLBACK_EMAIL_PROPERTY] ?? "").trim() !== "";
  return fallbackFilled ? BCBA_FALLBACK_EMAIL_PROPERTY : BCBA_PRIMARY_EMAIL_PROPERTY;
}

// B9 and T9 (decision 50, 2026-11-23): CentralReach Meta 138069 Personal Email reads
// `personal_email` (label "Personal Email (backup only, never emailed)") on the BCBA and on the
// BT/RBT. The primary email stays on `email`.
export const EMPLOYEE_PERSONAL_EMAIL_PROPERTY = "personal_email";

// Q8 (D-2026-12-09-18): the core payload keys whose HubSpot value could not be read, so the
// worker keeps CentralReach's value for them on an update (keepUnwrittenCoreFields) and keeps
// their saved hashes. coreFieldByProperty: HubSpot property -> core key, per employee type.
function unreadableCoreFieldsOf(coreFieldByProperty, unreadableValueProperties, dateOfBirthStatus) {
  const fields = Object.entries(coreFieldByProperty)
    .filter(([property]) => unreadableValueProperties.includes(property))
    .map(([, field]) => field);
  return dateOfBirthStatus === "unreadable" ? [...fields, "dateOfBirth"] : fields;
}

function employeeDateFields(properties, property) {
  if (!Object.prototype.hasOwnProperty.call(properties || {}, property)) {
    return { dateOfBirth: null, dateOfBirthStatus: "missing" };
  }
  const read = readTextDate(properties[property]);
  if (read === "blank" || read === "unreadable") {
    return { dateOfBirth: null, dateOfBirthStatus: read };
  }
  return { dateOfBirth: read, dateOfBirthStatus: "date" };
}

function buildHubspotRecordUrl({ portalId, objectTypeId, recordId }) {
  const portal = String(portalId || "").trim();
  const type = String(objectTypeId || "").trim();
  const id = String(recordId || "").trim();
  if (!portal || !type || !id) {
    return null;
  }
  return `https://app.hubspot.com/contacts/${portal}/record/${type}/${id}`;
}

function buildMissingPortalWarning() {
  return {
    code: "missing_hubspot_portal_id",
    message: "HUBSPOT_PORTAL_ID is not set; skipping HubSpot record link metadata writeback."
  };
}

// A HubSpot multi-checkbox stores its ticked options joined by ";".
function multiCheckboxValues(value) {
  return String(value ?? "")
    .split(";")
    .map((option) => option.trim())
    .filter(Boolean);
}

// Contract P.5 (d). The Work State(s) options of HubSpot `location` that have a code today.
// New Mexico and Virginia are `location` options too, but their mapping is deferred until the
// client starts work in these states (package item 11), so they are not here (BL3, TL2; O-6).
const WORK_STATE_CODES = {
  Colorado: "CO",
  "New Jersey": "NJ",
  "New York": "NY"
};

const WORK_STATES_WITHOUT_LABEL = ["New Mexico", "Virginia"];

// One state label per Work State (BL2, TL1).
const STATE_LABELS = {
  CO: CENTRAL_REACH_EMPLOYEE_LABELS.CO_EMPLOYEE,
  NJ: CENTRAL_REACH_EMPLOYEE_LABELS.NJ_EMPLOYEE,
  NY: CENTRAL_REACH_EMPLOYEE_LABELS.NY_EMPLOYEE
};

// TL3, row 5.12: bt_rbt_type by Work State. A BT gets Behavior Technician, an RBT gets RBT.
const ROLE_LABELS = {
  BT: {
    CO: CENTRAL_REACH_EMPLOYEE_LABELS.BT_CO,
    NJ: CENTRAL_REACH_EMPLOYEE_LABELS.BT_NJ,
    NY: CENTRAL_REACH_EMPLOYEE_LABELS.BT_NY
  },
  RBT: {
    CO: CENTRAL_REACH_EMPLOYEE_LABELS.RBT_CO,
    NJ: CENTRAL_REACH_EMPLOYEE_LABELS.RBT_NJ,
    NY: CENTRAL_REACH_EMPLOYEE_LABELS.RBT_NY
  }
};

// The labels the integration manages for a BT/RBT or a BCBA. A managed label that is not required
// is removed (rule 5.6). The base labels (All Employees, Clinical, the BCBA header, the BT/RBT
// header) are never in these lists.
const ALL_ROLE_LABEL_IDS = Object.freeze([
  ...Object.values(ROLE_LABELS.BT),
  ...Object.values(ROLE_LABELS.RBT)
]);

// Decision 35 (row 5.12): the six role labels are managed only when bt_rbt_type is BT or RBT.
// A type that is blank, or any other value (such as "BT to RBT": a sandbox option, and a hidden
// option in production too; the production read of 2026-11-24 found 1 record holding it),
// manages no role label, so a role label the person already holds in CentralReach is left alone.
// The state labels are always managed.
// 12/29: a Work State the rules do not know leaves the state labels alone too (workStatesUnmapped).
function managedBtRbtLabels(btRbtType, workStatesUnmapped) {
  const stateLabelIds = workStatesUnmapped ? [] : Object.values(STATE_LABELS);
  return Object.hasOwn(ROLE_LABELS, btRbtType ?? "")
    ? [...stateLabelIds, ...(workStatesUnmapped ? [] : ALL_ROLE_LABEL_IDS)]
    : stateLabelIds;
}

// BL5, BL6, row 5.6 (Zeke 2026-11-25, "BCBA label group settled"): the BCBA credential labels, read
// from the three per-state multi-checkboxes, keyed by the option's stored value. The CentralReach
// labels are stateless, so the same payor in two states sends its label once.
// `null`: a known option with no CentralReach label (MCD-NJ, Horizon-NJ); it sends nothing and raises
// no warning. An option not listed here (a renamed option, say) also sends nothing, so its label is
// removed, and raises `unmapped_credential_option`. `credentialed_insurances__ny` is never read.
// Zeke 12/09 (C4, workbook BCBA column D in order): Aetna, Cigna and Carelon come from the NY
// credential only; the CO and NJ Aetna / Cigna / Carelon options are known but send nothing (this
// reverses the 11/25 rule). The three labels stay managed (the NY rows keep them in the list), so a
// BCBA credentialed for them in CO or NJ only has a held one removed on the next sync.
// The NJ options `Aetna` and `Cigna` exist in production only (2026-11-25 option read).
// Zeke 2026-11-25: production's NJ options are "Aetna-NJ" and "Cigna-NJ"; both spellings are mapped
// until he confirms whether those are the stored values or the display labels. May need to change.
export const BCBA_CREDENTIAL_LABELS_BY_PROPERTY = Object.freeze({
  ny_insurance_labels: Object.freeze({
    "MCD FFS-NY": CENTRAL_REACH_EMPLOYEE_LABELS.NY_MEDICAID,
    "Aetna-NY": CENTRAL_REACH_EMPLOYEE_LABELS.AETNA,
    "Cigna-NY": CENTRAL_REACH_EMPLOYEE_LABELS.CIGNA,
    "Carelon-NY": CENTRAL_REACH_EMPLOYEE_LABELS.CARELON
  }),
  co_insurance_labels: Object.freeze({
    "MCD-CO": CENTRAL_REACH_EMPLOYEE_LABELS.CO_MEDICAID,
    "Aetna-CO": null,
    "Cigna-CO": null,
    "Carelon-CO": null
  }),
  nj_insurance_labels: Object.freeze({
    Aetna: null,
    "Aetna-NJ": null,
    Cigna: null,
    "Cigna-NJ": null,
    "MCD-NJ": null,
    "Horizon-NJ": null
  })
});

const CREDENTIAL_LABEL_IDS = [
  ...new Set(
    Object.values(BCBA_CREDENTIAL_LABELS_BY_PROPERTY)
      .flatMap((options) => Object.values(options))
      .filter(Boolean)
  )
];

// The credential labels the ticked options require, with no duplicates.
function requiredCredentialLabels(properties) {
  const labelIds = Object.entries(BCBA_CREDENTIAL_LABELS_BY_PROPERTY).flatMap(([property, options]) =>
    multiCheckboxValues(properties[property])
      .filter((option) => Object.hasOwn(options, option))
      .map((option) => options[option])
  );
  return [...new Set(labelIds.filter(Boolean))];
}

// Review F1: one warning per credential property holding an option the table does not list, by
// property name only (BR21). It changes no label and does not stop the sync.
function unmappedCredentialOptionWarnings(properties) {
  return Object.entries(BCBA_CREDENTIAL_LABELS_BY_PROPERTY)
    .filter(([property, options]) =>
      multiCheckboxValues(properties[property]).some((option) => !Object.hasOwn(options, option))
    )
    .map(([property]) => ({
      code: "unmapped_credential_option",
      message: `${property} holds an option with no CentralReach mapping; no credential label is sent for it.`
    }));
}

const BCBA_MANAGED_LABEL_IDS = Object.freeze([
  ...Object.values(STATE_LABELS),
  CENTRAL_REACH_EMPLOYEE_LABELS.BCBA_COLORADO,
  CENTRAL_REACH_EMPLOYEE_LABELS.BCBA_LBA_NJ,
  CENTRAL_REACH_EMPLOYEE_LABELS.BCBA_LBA_NY,
  CENTRAL_REACH_EMPLOYEE_LABELS.GRAD_STUDENT_LBA_NY,
  ...CREDENTIAL_LABEL_IDS,
  CENTRAL_REACH_EMPLOYEE_LABELS.SALARIED,
  CENTRAL_REACH_EMPLOYEE_LABELS.BILLING_HOLD_MEDICAID_AFFILIATION
]);

// 12/29: the labels each BCBA property decides. A filled value outside `known` leaves them alone.
const BCBA_LABEL_GROUPS = [
  {
    property: "assign_states",
    known: ["Assign NY", "Assign NJ", "Assign CO"],
    labelIds: [CENTRAL_REACH_EMPLOYEE_LABELS.BCBA_COLORADO, CENTRAL_REACH_EMPLOYEE_LABELS.BCBA_LBA_NJ]
  },
  {
    property: "lba_licensure__ny",
    known: ["Yes", "In Process", "No", "Grad Permit"],
    labelIds: [
      CENTRAL_REACH_EMPLOYEE_LABELS.BCBA_LBA_NY,
      CENTRAL_REACH_EMPLOYEE_LABELS.GRAD_STUDENT_LBA_NY
    ]
  },
  {
    property: "cr_billing_hold_label",
    known: ["Yes", "No"],
    labelIds: [CENTRAL_REACH_EMPLOYEE_LABELS.BILLING_HOLD_MEDICAID_AFFILIATION]
  }
];

function unmappedBcbaLabelGroups(properties) {
  return BCBA_LABEL_GROUPS.filter(({ property, known }) =>
    multiCheckboxValues(properties[property]).some((value) => isUnmappedValue(value, known))
  );
}

// Reads `location` into state codes, sorted, with no duplicates. An option with no code is left
// out and reported, by property name only.
function readWorkStates(properties) {
  const options = multiCheckboxValues(properties.location);
  const codes = options
    .filter((option) => Object.hasOwn(WORK_STATE_CODES, option))
    .map((option) => WORK_STATE_CODES[option]);
  const warnings = [];
  if (codes.length < options.length) {
    warnings.push({
      code: "unmapped_work_state",
      message:
        "location holds a Work State option with no CentralReach mapping; no state label is sent for it."
    });
  }
  // 12/29: New Mexico and Virginia are known options with no label yet (constants/centralReach.mjs).
  const workStatesUnmapped = options.some(
    (option) => !Object.hasOwn(WORK_STATE_CODES, option) && !WORK_STATES_WITHOUT_LABEL.includes(option)
  );
  return {
    workStates: [...new Set(codes)].sort(),
    workLocationCount: new Set(options).size,
    warnings,
    workStatesUnmapped
  };
}

function requiredBtRbtLabels({ btRbtType, workStates }) {
  const roleLabels = Object.hasOwn(ROLE_LABELS, btRbtType ?? "") ? ROLE_LABELS[btRbtType] : {};
  return [
    CENTRAL_REACH_EMPLOYEE_LABELS.ALL_EMPLOYEES,
    // Q-052 (Zeke 2026-12-02): the BT/RBT header, on every BT/RBT record whatever its values.
    CENTRAL_REACH_EMPLOYEE_LABELS.BT_RBT,
    CENTRAL_REACH_EMPLOYEE_LABELS.CLINICAL,
    ...workStates.map((code) => STATE_LABELS[code]),
    ...workStates.map((code) => roleLabels[code])
  ].filter(Boolean);
}

function requiredBcbaLabels({ properties, workStates }) {
  const assignStates = multiCheckboxValues(properties.assign_states);
  const lbaLicensure = trimOrNull(properties.lba_licensure__ny);
  return [
    CENTRAL_REACH_EMPLOYEE_LABELS.ALL_EMPLOYEES,
    CENTRAL_REACH_EMPLOYEE_LABELS.BCBA,
    CENTRAL_REACH_EMPLOYEE_LABELS.CLINICAL,
    ...workStates.map((code) => STATE_LABELS[code]),
    // BL4, row 5.5. lba_licensure__ny "No" (shown as "Will Apply") gets no label.
    assignStates.includes("Assign CO") && CENTRAL_REACH_EMPLOYEE_LABELS.BCBA_COLORADO,
    assignStates.includes("Assign NJ") && CENTRAL_REACH_EMPLOYEE_LABELS.BCBA_LBA_NJ,
    lbaLicensure === "Yes" && CENTRAL_REACH_EMPLOYEE_LABELS.BCBA_LBA_NY,
    lbaLicensure === "Grad Permit" && CENTRAL_REACH_EMPLOYEE_LABELS.GRAD_STUDENT_LBA_NY,
    // BL5, BL6, row 5.6: NY Medicaid, CO Medicaid, Aetna, Cigna and Carelon.
    ...requiredCredentialLabels(properties),
    // B10, row 5.7.
    trimOrNull(properties.work_status) === "Salaried" && CENTRAL_REACH_EMPLOYEE_LABELS.SALARIED,
    // BL7, row 5.8.
    trimOrNull(properties.cr_billing_hold_label) === "Yes" &&
      CENTRAL_REACH_EMPLOYEE_LABELS.BILLING_HOLD_MEDICAID_AFFILIATION
  ].filter(Boolean);
}

function buildBtRbtPayload({ record, config }) {
  const properties = record?.properties || {};
  const recordId = properties.hs_object_id || record?.id;
  const dateFields = employeeDateFields(properties, EMPLOYEE_DATE_OF_BIRTH_PROPERTY);
  // F-1: a filled phone, email, state or gender that cannot be converted is named in
  // unreadableValueProperties and sent as nothing. Q8: the worker skips it with a warning (a bad
  // email on a create still ends the run as `error`).
  const { valueOf, unreadableValueProperties } = createValueReader(properties);
  // T4, row 5.9: the mailing state is state_home. The Work States (`location`) drive the labels.
  const stateCode = valueOf(readStateCode, "state_home");
  const { workStates, workLocationCount, warnings, workStatesUnmapped } = readWorkStates(properties);
  const btRbtType = String(properties.bt_rbt_type || "").trim().toUpperCase() || null;
  if (btRbtType && !Object.hasOwn(ROLE_LABELS, btRbtType)) {
    warnings.push({
      code: "unmapped_bt_rbt_type",
      message: "bt_rbt_type holds a value that is not BT or RBT; no role label is sent or removed."
    });
  }

  const employeePayload = {
    externalSystemId: externalSystemIdForCreate(recordId, { workdayId: properties.workday_id, config }),
    firstName: trimOrNull(properties.first_name),
    lastName: trimOrNull(properties.last_name),
    gender: valueOf(readGender, "gender", GENDER_OPTIONS),
    dateOfBirth: dateFields.dateOfBirth,
    primaryEmail: valueOf(readEmail, "email"),
    addressLine1: trimOrNull(properties.street_home),
    // T5: home_apt stays as line 2 until O-20 is decided.
    addressLine2: trimOrNull(properties.home_apt),
    city: trimOrNull(properties.location_city),
    stateProvince: stateCode,
    zipPostalCode: trimOrNull(properties.postal_code_home),
    phoneCell: valueOf(readPhone, "employee_phone")
  };

  // T6, row 5.10: "street, apartment, city, state zip".
  const workAddress = [
    [
      trimOrNull(properties.street_address__work_),
      trimOrNull(properties.apartment__work),
      trimOrNull(properties.city__work_)
    ]
      .filter(Boolean)
      .join(", "),
    [trimOrNull(properties.state__work_), trimOrNull(properties.postal_code__work_)]
      .filter(Boolean)
      .join(" ")
  ]
    .filter(Boolean)
    .join(", ");

  const hubspotRecordUrl = buildHubspotRecordUrl({
    portalId: config?.hubspot?.hubspotPortalId,
    objectTypeId: config?.hubspot?.btRbtObjectTypeId,
    recordId: properties.hs_object_id || record?.id
  });

  // T9 held (2026-11-23): BT/RBT personal email is not sent until the field is confirmed with Danny and the client (O-51).
  const metadataValues = {};
  const keepFieldIds = [];
  addWorkdayIdField({ properties, metadataValues, keepFieldIds, warnings });
  if (workAddress) {
    metadataValues[CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.WORK_ADDRESS] = workAddress;
  }
  // Guide [GER-BT] "Active Case Load": display-only, from active_cases_count. Zero is a valid value.
  const activeCaseCount = trimOrNull(properties.active_cases_count);
  if (activeCaseCount !== null) {
    metadataValues[CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.ACTIVE_CASE_COUNT] = activeCaseCount;
  }
  if (hubspotRecordUrl) {
    metadataValues[CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.HUBSPOT_LINK_TO_BT_RBT_RECORD] =
      hubspotRecordUrl;
  } else if (!String(config?.hubspot?.hubspotPortalId || "").trim()) {
    warnings.push(buildMissingPortalWarning());
  }

  return {
    employeePayload,
    metadataValues,
    warnings,
    keepFieldIds,
    requiredLabelIds: requiredBtRbtLabels({ btRbtType, workStates }),
    managedLabelIds: managedBtRbtLabels(btRbtType, workStatesUnmapped),
    workStates,
    workLocationCount,
    stateCode,
    employeeFamily: HUBSPOT_EMPLOYEE_TYPES.BT_RBT,
    emailField: "email",
    dateOfBirthField: EMPLOYEE_DATE_OF_BIRTH_PROPERTY,
    dateOfBirthStatus: dateFields.dateOfBirthStatus,
    unreadableValueProperties,
    unreadableCoreFields: unreadableCoreFieldsOf(
      { gender: "gender", email: "primaryEmail", state_home: "stateProvince", employee_phone: "phoneCell" },
      unreadableValueProperties,
      dateFields.dateOfBirthStatus
    )
  };
}

function buildBcbaPayload({ record, config, careCoordinator, allowEmailFallback = false }) {
  const properties = record?.properties || {};
  const recordId = properties.hs_object_id || record?.id;
  const dateFields = employeeDateFields(properties, EMPLOYEE_DATE_OF_BIRTH_PROPERTY);
  // B7, row 5.2: the mailing address reads the Contact mirrors. The Work States (`location`) drive
  // the labels.
  const { valueOf, unreadableValueProperties } = createValueReader(properties);
  const stateCode = valueOf(readStateCode, "state_home");
  const { workStates, workLocationCount, warnings, workStatesUnmapped } = readWorkStates(properties);
  warnings.push(...unmappedCredentialOptionWarnings(properties));
  const unmappedGroups = unmappedBcbaLabelGroups(properties);
  warnings.push(...unmappedGroups.map(({ property }) => unmappedLabelValueWarning(property)));
  const labelsLeftAlone = [
    ...unmappedGroups.flatMap(({ labelIds }) => labelIds),
    ...(workStatesUnmapped ? Object.values(STATE_LABELS) : [])
  ];
  const emailProperty = bcbaPrimaryEmailProperty(properties, { allowEmailFallback });
  if (emailProperty !== BCBA_PRIMARY_EMAIL_PROPERTY) {
    // Notes a filled but malformed ucaba_email_address as unreadable (name only); not sent.
    valueOf(readEmail, BCBA_PRIMARY_EMAIL_PROPERTY);
  }

  const employeePayload = {
    externalSystemId: externalSystemIdForCreate(recordId, { workdayId: properties.workday_id, config }),
    firstName: trimOrNull(properties.first_name),
    lastName: trimOrNull(properties.last_name),
    // B6, row 5.1: gender_new, never the archived gender.
    gender: valueOf(readGender, "gender_new", GENDER_OPTIONS),
    dateOfBirth: dateFields.dateOfBirth,
    primaryEmail: valueOf(readEmail, emailProperty),
    addressLine1: trimOrNull(properties.address),
    addressLine2: trimOrNull(properties.apartment__home),
    city: trimOrNull(properties.city_home),
    stateProvince: stateCode,
    zipPostalCode: trimOrNull(properties.postal_code_home),
    phoneCell: valueOf(readPhone, "employee_phone")
  };

  const hubspotRecordUrl = buildHubspotRecordUrl({
    portalId: config?.hubspot?.hubspotPortalId,
    objectTypeId: config?.hubspot?.bcbaObjectTypeId,
    recordId: properties.hs_object_id || record?.id
  });

  const metadataValues = {
    [CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.BCBA_MEDICAID_ID_NY]: trimOrNull(
      properties.medicaid_id__ny
    ),
    [CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.BCBA_MEDICAID_ID_NJ]: trimOrNull(
      properties.medicaid_id__nj
    ),
    [CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.BCBA_MEDICAID_ID_CO]: trimOrNull(
      properties.medicaid_id__co
    )
  };

  // B9, row 6.4 (decision 50): the personal email is the BCBA record's own `personal_email`,
  // not the primary email source. A filled email that fails the format check is unreadable
  // (F-1). 11/26 Zeke: a blank never clears CentralReach's Personal Email: the key is left out
  // and 138069 is named in keepFieldIds, so the worker omits it (not sent, not cleared, saved
  // hash kept). Q8 (D-2026-12-09-18): an unreadable one is kept the same way (a null value would
  // clear a Personal Email the integration wrote) and stays named in unreadableValueProperties.
  const keepFieldIds = [];
  addWorkdayIdField({ properties, metadataValues, keepFieldIds, warnings });
  const personalEmail = valueOf(readEmail, EMPLOYEE_PERSONAL_EMAIL_PROPERTY);
  if (personalEmail === null) {
    keepFieldIds.push(CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.PERSONAL_EMAIL);
  } else {
    metadataValues[CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.PERSONAL_EMAIL] = personalEmail;
  }

  if (hubspotRecordUrl) {
    metadataValues[CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.HUBSPOT_LINK_TO_BCBA_RECORD] =
      hubspotRecordUrl;
  } else if (!String(config?.hubspot?.hubspotPortalId || "").trim()) {
    warnings.push(buildMissingPortalWarning());
  }

  // B11 (O-17, Q-054): Care Coordinator 140495, the same rule as the Case 138851: the BCBA owner
  // the worker read (careCoordinator). No owner (null, a blank owner ID): blank, which clears a
  // value the integration wrote. A deactivated owner sends its name (12/04 Zeke). Not ready (not
  // read, no owner returned for the ID, or no name or email): the key is left out and the worker's
  // omit list names 140495, so it is not sent and not cleared.
  const coordinator = careCoordinatorValue(careCoordinator);
  if (coordinator.warning) {
    warnings.push(coordinator.warning);
  }
  if (!coordinator.omit) {
    metadataValues[CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.BCBA_CARE_COORDINATOR] = coordinator.value;
  }

  return {
    employeePayload,
    metadataValues,
    warnings,
    keepFieldIds,
    requiredLabelIds: requiredBcbaLabels({ properties, workStates }),
    managedLabelIds: BCBA_MANAGED_LABEL_IDS.filter((id) => !labelsLeftAlone.includes(id)),
    workStates,
    workLocationCount,
    stateCode,
    employeeFamily: HUBSPOT_EMPLOYEE_TYPES.BCBA,
    emailField: emailProperty,
    dateOfBirthField: EMPLOYEE_DATE_OF_BIRTH_PROPERTY,
    dateOfBirthStatus: dateFields.dateOfBirthStatus,
    unreadableValueProperties,
    unreadableCoreFields: unreadableCoreFieldsOf(
      {
        gender_new: "gender",
        [emailProperty]: "primaryEmail",
        state_home: "stateProvince",
        employee_phone: "phoneCell"
      },
      unreadableValueProperties,
      dateFields.dateOfBirthStatus
    )
  };
}

// CONTRACT P.5 (a): labels. Every mapper returns two lists of CentralReach label IDs (rule 5.6).
//   requiredLabelIds  the labels the record must hold now. The base labels are always in it.
//   managedLabelIds   the labels the integration manages for this record, required now or not
//                     (rows 5.4 to 5.8, 5.11, 5.12). For a BCBA the list is fixed. For a BT/RBT
//                     it always holds the three state labels, and holds the six role labels only
//                     when bt_rbt_type is BT or RBT (decision 35): with a blank or any other type
//                     no role label is required or removed, and a non-blank one adds the warning
//                     unmapped_bt_rbt_type, which names the property, never the value.
// The worker passes both to the label sender (contract (e) in src/lib/centralReachClient.mjs).
// The sender posts: what CentralReach holds, minus managed, plus required. Every ID in
// requiredLabelIds must be in CENTRAL_REACH_SENDABLE_LABEL_IDS (src/constants/centralReach.mjs).
// A remove-only ID may be in managedLabelIds and never in requiredLabelIds.
//
// CONTRACT P.5 (d): work states and the contact form (rule 5.9, row 5.13).
//   workStates  the record's Work State(s) from HubSpot `location`, as upper-case two-letter
//               state codes with no duplicates, for example ["CO", "NY"]. Empty when `location`
//               is blank. Returned for BT/RBT and for BCBA.
//               Only Colorado, New Jersey and New York have a code today. Any other `location`
//               option is left out of workStates, and the mapper adds a warning that names the
//               property, never the value. It is not an error: the record still syncs, gets no
//               state label for that option, and an update works as usual; a create is held (next).
//   workLocationCount  how many options `location` holds, the ones with no code included. More
//               than one holds a BT/RBT create (12/29), never a BCBA one (12/30).
// The worker passes workStates to createOrUpdateEmployee on a create, and getEmployeeContactForm
// (src/lib/centralReachClient.mjs) picks the form from the employee type and these codes.
//
// CONTRACT P.5 (c), employee side: an input that could not be read (rule 5.8). The worker fills
// every field of knownMetadataFieldIds (employeeProperties.mjs) that the mapper leaves out with a
// blank, and a blank can become a clear. So leaving a key out is not enough here: the worker
// names the field ID in its omitFieldIds list (src/workflows/employeeSyncWorkflow.mjs), and that
// field is then not sent and not cleared. Row 3.18: the worker also keeps the field's saved hash
// in the link record and leaves the field out of the changed fields, so a later blank in HubSpot
// still sends the clear.
// careCoordinator (BCBA only, B11, Q-054): the record owner as the worker read it from the owners
// API, { firstName, lastName, email } (active or archived owner), null (blank owner ID: 140495 is
// cleared) or { notFound: true } (no owner returned for the ID: 140495 is left out with a warning).
// The mapper calls no API. A BT/RBT has no Care Coordinator field.
// allowEmailFallback (BCBA only, Zeke 12/14): the worker sets it on a create and on a placeholder
// it created and still holds Inactive. Default false: ucaba_email_address only.
export function buildEmployeePayload({ record, employeeType, config, careCoordinator, allowEmailFallback = false }) {
  if (employeeType === HUBSPOT_EMPLOYEE_TYPES.BT_RBT) {
    return buildBtRbtPayload({ record, config });
  }
  if (employeeType === HUBSPOT_EMPLOYEE_TYPES.BCBA) {
    return buildBcbaPayload({ record, config, careCoordinator, allowEmailFallback });
  }
  throw new Error("Unsupported employeeType");
}
