import {
  CENTRAL_REACH_CLIENT_LABELS,
  CENTRAL_REACH_CLIENT_METADATA_FIELDS,
  CENTRAL_REACH_CLIENT_STAFFING_LABELS,
  CENTRAL_REACH_REMOVE_ONLY_LABEL_IDS,
  SUPERVISING_BCBA_SUFFIX
} from "../../constants/centralReach.mjs";
import { HUBSPOT_CASE_OBJECT_TYPE_ID } from "../../constants/hubspot.mjs";
import { PHYSICIAN_NOT_SENT_CODES } from "../../constants/syncReasons.mjs";
import { readDate } from "../../lib/dates.mjs";
import { readCaseStateCode, readStateCode, UNREADABLE_SKIP_WARNINGS } from "../../lib/fieldFormats.mjs";
import { careCoordinatorValue } from "../shared/careCoordinator.mjs";
import { isUnmappedValue, unmappedLabelValueWarning } from "../shared/unmappedLabelValue.mjs";
import { CASE_STAGE_LABEL_GROUP_IDS, stageLabelsFor } from "./caseStageLabels.mjs";

function toTrimmedOrNull(value) {
  if (value === undefined || value === null) {
    return null;
  }
  const stringValue = String(value).trim();
  return stringValue || null;
}

function joinMetadataParts(parts) {
  const clean = parts.map((part) => toTrimmedOrNull(part)).filter(Boolean);
  return clean.length ? clean.join(", ") : null;
}

// Rule 5.7. A HubSpot date for a CentralReach metadata text field: MM/DD/YYYY, null when blank,
// UNREADABLE when it is filled and is not a real date. An unreadable date is never a blank.
const UNREADABLE = Symbol("unreadable date");

function toMetadataDate(value) {
  const read = readDate(value);
  if (read === "blank") {
    return null;
  }
  if (read === "unreadable") {
    return UNREADABLE;
  }
  const [yyyy, mm, dd] = read.split("-");
  return `${mm}/${dd}/${yyyy}`;
}

// C20, row 4.6 (owner's decision 2026-11-21): Total Assigned Hours is computed here, not read from
// the HubSpot formula total_hours_btrbt_12 (blank unless both inputs are filled). A blank input
// counts as 0; both blank sends a blank. The sum is rounded to 4 decimals (no 7.5 + 8.1 noise)
// and sent as text like the other Meta values. A filled input that is not a finite number is
// named in unreadableValueProperties (F-1); Q8: the whole field is skipped with a warning.
// 12/29 (Danny, approved by Zeke): the BT 2 hours count only while a BT 2 is on the case, exactly as
// HubSpot's corrected total_hours_bt1bt2_work_schedule: the BT 2 record ID is filled and the Case is
// not at "Ongoing-2nd BT Needed" or "Paused" (stage IDs, the same in both portals).
const BT_2_RECORD_ID_PROPERTY = "primary_bt_2__record_id__for_automation";
const STAGES_WITHOUT_BT_2_HOURS = new Set(["1341412767", "1344955718"]);

function hasBt2(dealProps) {
  return (
    toTrimmedOrNull(dealProps[BT_2_RECORD_ID_PROPERTY]) !== null &&
    !STAGES_WITHOUT_BT_2_HOURS.has(String(dealProps.dealstage ?? "").trim())
  );
}

function sumAssignedHours(dealProps, noteUnreadable) {
  const properties = [
    "hours_bt_work_schedule_1",
    ...(hasBt2(dealProps) ? ["bt_rbt_2_work_schedule"] : [])
  ];
  const parts = properties.map((property) => {
    const text = toTrimmedOrNull(dealProps[property]);
    if (text === null) {
      return null;
    }
    const hours = Number(text);
    if (!Number.isFinite(hours)) {
      noteUnreadable(property);
      return UNREADABLE;
    }
    return hours;
  });
  if (parts.includes(UNREADABLE)) {
    return UNREADABLE;
  }
  if (parts.every((hours) => hours === null)) {
    return null;
  }
  const sum = parts.reduce((total, hours) => total + (hours ?? 0), 0);
  return String(Number(sum.toFixed(4)));
}

// The stored option, or its "Other" text when the option is Other and the text is filled: the
// insurance carrier and its "Other" summary (C29 primary, C30 secondary), and Referral Source and
// "Referral - Other" (C36, item 2). Other with a blank text sends "Other". A blank option sends a
// blank field, even when the "Other" text is filled.
function optionOrOtherText(optionValue, otherTextValue) {
  const option = toTrimmedOrNull(optionValue);
  const otherText = toTrimmedOrNull(otherTextValue);

  if (option && option.toLowerCase() === "other") {
    return otherText || "Other";
  }

  return option || null;
}

// C31, row 4.23 (decision 32; 12/30). The stored values of n1_what_type_of_insurance, in lower case.
// Every type that starts with "Medicaid" (FFS, MCO, any state) uses the standard pair. "Unsure" or
// blank sends a blank field. Any other type is unknown: the field is left alone and noted.
const MEDICAID_INSURANCE_PREFIX = "medicaid";
const COMMERCIAL_INSURANCE_TYPES = Object.freeze(["commercial enrolled", "commercial oon"]);
const UNSURE_INSURANCE_TYPE = "unsure";
const NPI_LENGTH = 10;

function joinWithSpace(parts) {
  const clean = parts.map((part) => toTrimmedOrNull(part)).filter(Boolean);
  return clean.length ? clean.join(" ") : null;
}

// C31 (item 4, CF §9.3): "<name> <npi>", one space and no comma, as CentralReach holds it. A
// trailing commas and spaces typed after the name are dropped, in any mix; a name of only commas
// is blank. Name only or NPI only: that part alone.
function physicianWithNpi(name, npi) {
  return joinWithSpace([toTrimmedOrNull(name)?.replace(/[\s,]+$/, ""), npi]);
}

// A typed placeholder ("N/A", "none", "-", or an NPI of only zeros) is no physician: it counts as blank.
function physicianPair(name, npi) {
  const realName = physicianWithNpi(name);
  const realNpi = toTrimmedOrNull(npi);
  const cleanName = realName && NONE_LIKE_EXPLAIN.test(realName) ? null : realName;
  const cleanNpi = realNpi && (NONE_LIKE_EXPLAIN.test(realNpi) || /^0+$/.test(realNpi)) ? null : realNpi;
  const nameKey = (cleanName ?? "").replace(/\s+/g, " ").toLowerCase();
  const digits = String(cleanNpi ?? "").replace(/\D/g, "");
  const npiKey = digits.length === NPI_LENGTH ? digits : "";
  return {
    text: physicianWithNpi(cleanName, cleanNpi),
    nameKey,
    npiKey,
    complete: Boolean(nameKey && npiKey)
  };
}

// The same physician: the same NPI when both pairs have a full one (10 digits); otherwise the same name
// after trimming, case and spacing. When neither can be compared (a name alone in one pair, an NPI
// alone in the other), the pairs count as different: nothing proves they are one person.
function isSamePhysician(left, right) {
  if (left.npiKey && right.npiKey) {
    return left.npiKey === right.npiKey;
  }
  return Boolean(left.nameKey) && left.nameKey === right.nameKey;
}

// 12/30, commercial types: the only filled pair, or for one physician in both pairs the commercial
// one, unless only the standard one is complete. A pair is always sent as it is: a name is never
// joined with the other pair's NPI. A half-filled pair counts as filled (sent alone, as before).
function commercialPhysician(dealProps) {
  const standard = physicianPair(dealProps.physician_name, dealProps.npi_number);
  const commercial = physicianPair(
    dealProps.physician_name__commercial,
    dealProps.npi_number__commercial
  );
  if (!standard.text || !commercial.text) {
    return { value: commercial.text ?? standard.text };
  }
  if (!isSamePhysician(standard, commercial)) {
    return { omit: true, warning: { code: PHYSICIAN_NOT_SENT_CODES.DIFFERENT } };
  }
  return { value: standard.complete && !commercial.complete ? standard.text : commercial.text };
}

// { value }, or { omit, warning }: the field is neither sent nor cleared, so CentralReach keeps its
// value, and the worker notes the warning code on the HubSpot record.
function getPhysicianCredentialsByInsuranceType(dealProps) {
  const insuranceType = toTrimmedOrNull(dealProps.n1_what_type_of_insurance)?.toLowerCase();
  if (!insuranceType || insuranceType === UNSURE_INSURANCE_TYPE) {
    return { value: null };
  }
  if (insuranceType.startsWith(MEDICAID_INSURANCE_PREFIX)) {
    return { value: physicianWithNpi(dealProps.physician_name, dealProps.npi_number) };
  }
  if (COMMERCIAL_INSURANCE_TYPES.includes(insuranceType)) {
    return commercialPhysician(dealProps);
  }
  return {
    omit: true,
    warning: {
      code: PHYSICIAN_NOT_SENT_CODES.UNKNOWN_TYPE,
      property: "n1_what_type_of_insurance"
    }
  };
}

// C23, row 4.8. start and end are the two dates as toMetadataDate read them. One unreadable date
// makes the whole field unreadable.
function getAuthPeriodValue(start, end) {
  if (start === UNREADABLE || end === UNREADABLE) {
    return UNREADABLE;
  }
  if (start && end) {
    return `${start} - ${end}`;
  }
  return start || end || null;
}

// C22, row 4.7. initial_auth_tracks chooses the source. Blank or any other track: blank.
function getApprovedAuthHours(dealProps) {
  const track = toTrimmedOrNull(dealProps.initial_auth_tracks);
  if (track === "Prior Authorization Required") {
    return toTrimmedOrNull(dealProps.n97153_approved_assessment_hours_auth_req);
  }
  if (track === "No Prior Authorization Required") {
    return toTrimmedOrNull(dealProps.ia_hours_from_the_ia);
  }
  return null;
}

// C26, row 4.9 (package item 3; CF §10.3, §11.1). allergies stores Confirmed (shown as Yes) or
// Denial (shown as No). Real CentralReach holds the allergen text alone, and "None" for no
// allergy. Confirmed + explain: the explain, whitespace collapsed. Confirmed with a blank or
// none-like explain ("NA", "N/A", "none", "no", "-"): "Yes". Denial: "None", explain ignored.
const NONE_LIKE_EXPLAIN = /^(n\/?a|none|no|-+)\.?$/i;

function getKnownAllergies(dealProps) {
  const allergies = toTrimmedOrNull(dealProps.allergies);
  if (allergies === "Confirmed") {
    const explain = toTrimmedOrNull(dealProps.allergies__yes__explain)?.replace(/\s+/g, " ");
    return explain && !NONE_LIKE_EXPLAIN.test(explain) ? explain : "Yes";
  }
  if (allergies === "Denial") {
    return "None";
  }
  return null;
}

// C28 (package item 8; CF §10.2, §10.3). severity_level_clinical stores Level 1 to Level 3; real
// CentralReach holds the digit alone. Only `Level N` (any case or spacing) is sent as N; any
// other stored value is sent as stored.
function getSeverityLevel(dealProps) {
  const severity = toTrimmedOrNull(dealProps.severity_level_clinical);
  return severity?.match(/^Level\s*(\d+)$/i)?.[1] ?? severity;
}

// C33, row 4.11. phi_diagnosis stores Yes for the option shown as "Yes-F84.0"; every other
// option stores what it shows (guide appendix). Assumed text format (O-28): the option's display
// text, then diagnosis_other when filled.
function getDiagnosis(dealProps) {
  const diagnosis = toTrimmedOrNull(dealProps.phi_diagnosis);
  return joinMetadataParts([diagnosis === "Yes" ? "Yes-F84.0" : diagnosis, dealProps.diagnosis_other]);
}

// C24 and C25, rows 4.13 and 4.22. specific_home_location says where services happen.
const HOME_SERVICE_LOCATIONS = ["Child's House", "More Than One Location"];

// An apartment that only says "none" is blank (item 5, CF §12.4 rule 3).
const PLACEHOLDER_APARTMENT = /^(n\/?a|none|no|-+)\.?$/i;
const ZIP_AT_END = /\b\d{5}(-\d{4})?$/;
// The longest state name has three words ("District of Columbia").
const STATE_WORD_COUNTS = [1, 2, 3];

function addressPart(value) {
  return toTrimmedOrNull(value)?.replace(/\s+/g, " ") ?? null;
}

// A street that already holds a whole one-line address (CF §12.4 rule 4, tightened by O-59): a
// comma, a ZIP at the end, and a state (name or code) directly before the ZIP. "100 Main St,
// Suite 10001" and "PO Box, 12345" are streets, not whole addresses.
function holdsWholeAddress(streetText) {
  const zip = streetText.match(ZIP_AT_END);
  if (!streetText.includes(",") || !zip) {
    return false;
  }
  const words = streetText.slice(0, zip.index).replace(/,/g, " ").trim().split(/\s+/);
  return STATE_WORD_COUNTS.some(
    (count) => words.length > count && readStateCode(words.slice(-count).join(" ")).status === "value"
  );
}

// C24 (item 5, CF §12.4): CentralReach's two-line form, "<street> <apt>" + "\n" +
// "<City> <ST> <ZIP>", no commas, the apartment as stored. Street blank: null (nothing is sent).
// Line 2 empty: line 1 alone. A street that already holds a whole address gives both lines
// itself, and the separate city, state and ZIP are not added (they would repeat).
function twoLineAddress({ street, apt, city, stateCode, zip }) {
  const streetText = addressPart(street);
  if (!streetText) {
    return null;
  }
  const aptText = addressPart(apt);
  const apartment = aptText && !PLACEHOLDER_APARTMENT.test(aptText) ? aptText : null;
  const comma = streetText.indexOf(",");
  const wholeAddress = holdsWholeAddress(streetText);
  const line1 = joinWithSpace([wholeAddress ? streetText.slice(0, comma) : streetText, apartment]);
  if (!line1) {
    return null;
  }
  const line2 = wholeAddress
    ? addressPart(streetText.slice(comma + 1).replace(/,/g, " "))
    : joinWithSpace([addressPart(city), stateCode, addressPart(zip)]);
  return line2 ? `${line1}\n${line2}` : line1;
}

// Other Location: Service -State holds full state names; blank or unreadable falls back to the
// Case state (stateregion, else location). The payload logs any stateregion warning, not this.
function otherLocationStateCode(dealProps) {
  const serviceState = readStateCode(dealProps.service__stateregion_2);
  return serviceState.status === "value" ? serviceState.value : readCaseStateCode(dealProps).code;
}

// C24, row 4.13 (item 5): built from the parts, not from full_home_address (guide line 364 names
// it; it cannot be put in CentralReach's form reliably; guide note D11, insert C).
function getServiceLocationAddress(dealProps) {
  const location = toTrimmedOrNull(dealProps.specific_home_location);
  if (HOME_SERVICE_LOCATIONS.includes(location)) {
    return twoLineAddress({
      street: dealProps.street_address,
      apt: dealProps.home_apt,
      city: dealProps.location_city,
      stateCode: readCaseStateCode(dealProps).code,
      zip: dealProps.postal_code
    });
  }
  if (location === "Other Location") {
    return twoLineAddress({
      street: dealProps.service__street_address,
      apt: dealProps.service__apt,
      city: dealProps.service__city,
      stateCode: otherLocationStateCode(dealProps),
      zip: dealProps.service__postal_code
    });
  }
  return null;
}

// C25, row 4.22 (item 5, question 7, decided 2026-11-24): `service_address__other` for More
// Than One Location. A value that, with its commas removed, is empty or only a state name or code
// (the workflow skeleton ",  , New York ") is null; a real address is sent as stored, trimmed.
function getServiceLocationAddress2(dealProps) {
  if (toTrimmedOrNull(dealProps.specific_home_location) !== "More Than One Location") {
    return null;
  }
  const value = toTrimmedOrNull(dealProps.service_address__other);
  const withoutCommas = addressPart(value?.replace(/,/g, ""));
  if (!withoutCommas || readStateCode(withoutCommas).status === "value") {
    return null;
  }
  return value;
}

// C11 and C14, row 4.14 (contract P.5 b). "First Last" for each staff record in the role, in
// record-ID order.
function staffNamesInRole(staffInRole) {
  const byRecordId = [...staffInRole].sort((left, right) =>
    String(left?.recordId ?? "").localeCompare(String(right?.recordId ?? ""), "en", { numeric: true })
  );
  return byRecordId.map((staff) =>
    [toTrimmedOrNull(staff?.firstName), toTrimmedOrNull(staff?.lastName)].filter(Boolean).join(" ")
  );
}

// The roles of each generic staff name field (item 10, C15). Outgoing BT 1 / 2 join Primary BT
// 1 / 2 while the label is on the Case. The worker reads the field IDs to name the fields whose
// input was not read (contract P.5 (c)). The supervising roles are not here: 131308 is built only
// by supervisingBcbaValue (order, suffix, Grad Permit switch).
export const STAFF_FIELD_ROLES = {
  [CENTRAL_REACH_CLIENT_METADATA_FIELDS.INITIAL_ASSESSMENT_BCBA]: ["initialAssessmentBcba"],
  [CENTRAL_REACH_CLIENT_METADATA_FIELDS.REASSESSMENT_BCBA]: ["reEvaluationBcba"],
  [CENTRAL_REACH_CLIENT_METADATA_FIELDS.BT_1_NAME]: ["primaryBt1", "outgoingBt1"],
  [CENTRAL_REACH_CLIENT_METADATA_FIELDS.BT_2_NAME]: ["primaryBt2", "outgoingBt2"]
};

// The staff of all a field's roles, one entry per record ID (one BT on both 76 and 131 is named
// once). undefined when a role's list was not passed (not read).
function staffOfRoles(staffNames, roles) {
  if (!roles.every((role) => Array.isArray(staffNames?.[role]))) {
    return undefined;
  }
  const byId = new Map();
  for (const staff of roles.flatMap((role) => staffNames[role])) {
    const recordId = String(staff?.recordId ?? "");
    if (!byId.has(recordId)) {
      byId.set(recordId, staff);
    }
  }
  return [...byId.values()];
}

// The first role of a field that holds a staff record with no readable name, or null.
function namelessRole(staffNames, roles) {
  return (
    roles.find((role) => staffNamesInRole(staffNames?.[role] || []).some((name) => !name)) ?? null
  );
}

// The generic staff fields that hold a staff record with no readable name. The mapper leaves
// those fields out and warns; the worker names the same fields in its omit list (row 3.18), so
// their saved hashes are kept.
export function staffFieldsWithoutName(staffNames) {
  return Object.entries(STAFF_FIELD_ROLES)
    .filter(([, roles]) => staffOfRoles(staffNames, roles) && namelessRole(staffNames, roles))
    .map(([fieldId]) => fieldId);
}

function namelessWarning(role) {
  return {
    code: "staff_name_unreadable",
    role,
    message: `A staff record in the role ${role} has no first or last name; the field is not sent.`
  };
}

// The four staff name fields: the names of a field's roles joined by ", " in record-ID order
// (assumed format, O-28), and a blank field when nobody holds them. Rule 5.8: a role whose list
// was not passed was not read, and a staff record with no readable name is not "nobody". In both
// cases the field's key is left out; the second also gets a warning that names the role, never a
// value.
function staffNameFields(staffNames) {
  const fields = {};
  const warnings = [];
  for (const [fieldId, roles] of Object.entries(STAFF_FIELD_ROLES)) {
    const staff = staffOfRoles(staffNames, roles);
    if (!staff) {
      continue;
    }
    const role = namelessRole(staffNames, roles);
    if (role) {
      warnings.push(namelessWarning(role));
      continue;
    }
    fields[fieldId] = joinMetadataParts(staffNamesInRole(staff));
  }
  return { fields, warnings };
}

// C12 and C13 (items 9 and 10, package rules 1 to 7). A field value is { value } or { omit }:
// an omitted field is not sent and not cleared, and the worker names it in its omit list so its
// saved hash is kept (gap c). `warning` is set when staff must fix HubSpot data.
const OMIT = Object.freeze({ omit: true });

// 131308 reads these roles in this order: the first that holds a BCBA wins (rule 4).
const SUPERVISING_BCBA_ROLES = Object.freeze([
  "supervisingBcba",
  "subBcba",
  "outgoingSubBcba",
  "outgoingSupervisingBcba"
]);

// "First Last" with single spaces inside each name ("Sample  Person" -> "Sample Person").
function singleSpaced(names) {
  return names.map((name) => name.replace(/\s+/g, " "));
}

// The 82 BCBAs that are Grad Permit holders (lba_licensure__ny = Grad Permit, read by the worker).
function gradPermitHolders(supervising) {
  return supervising.filter((staff) => staff?.gradPermitHolder === true);
}

// Item 9 rule 7 (question 26, decided 2026-11-24): several 82 BCBAs, only some of them holders.
// Both 131308 and 136052 are left out (not sent, not cleared, hashes kept) with one warning, until
// staff fix the associations. The worker skips the supervisor read for this case.
export function mixedGradPermitHolders(supervising) {
  const holders = gradPermitHolders(supervising).length;
  return holders > 0 && holders < supervising.length;
}

const MIXED_HOLDERS_WARNING = Object.freeze({
  code: "grad_permit_mixed_supervising_bcba",
  role: "supervisingBcba",
  message:
    "Some Supervising BCBAs are Grad Permit holders and some are not; Supervising BCBA and Grad Permit Holder are not sent."
});

// Item 9 rule 5 and guide insert E: the typed supplier, trimmed and without trailing commas, plus
// " BCBA LBA", unless it already holds "BCBA" or "LBA" as a word (then as typed). Blank (or
// commas only): null, which the caller turns into "send nothing" (insert E).
function supplierWithSuffix(text) {
  const typed = toTrimmedOrNull(text);
  if (!typed || /\b(BCBA|LBA)\b/i.test(typed)) {
    return typed;
  }
  const name = typed.replace(/[\s,]+$/, "");
  return name ? `${name}${SUPERVISING_BCBA_SUFFIX}` : null;
}

// One "<First> <Last> BCBA LBA" per BCBA, ", " between them, in record-ID order.
function bcbaNamesWithSuffix(staff, role) {
  const names = staffNamesInRole(staff);
  if (names.some((name) => !name)) {
    return { ...OMIT, warning: namelessWarning(role) };
  }
  return { value: singleSpaced(names).map((name) => `${name}${SUPERVISING_BCBA_SUFFIX}`).join(", ") };
}

// Supervising BCBA 131308 (rules 3 to 5 and 7), from the staff and the Case's typed supplier.
export function supervisingBcbaValue(staffNames, dealProps) {
  if (!SUPERVISING_BCBA_ROLES.every((role) => Array.isArray(staffNames?.[role]))) {
    return OMIT;
  }
  const supervising = staffNames.supervisingBcba;
  if (mixedGradPermitHolders(supervising)) {
    return { ...OMIT, warning: MIXED_HOLDERS_WARNING };
  }
  const holders = gradPermitHolders(supervising);
  if (holders.length > 0) {
    // Rule 3: the holders' 151 supervisors, never a holder's own name.
    if (!holders.every((holder) => Array.isArray(holder.supervisors))) {
      return OMIT;
    }
    if (holders.some((holder) => holder.supervisors.length === 0)) {
      return {
        ...OMIT,
        warning: {
          code: "grad_permit_supervisor_missing",
          role: "supervisingBcba",
          message: "A Grad Permit holder has no Grad Permit Supervisor link; the field is not sent."
        }
      };
    }
    const supervisors = new Map(
      holders.flatMap((holder) => holder.supervisors).map((staff) => [String(staff?.recordId), staff])
    );
    return bcbaNamesWithSuffix([...supervisors.values()], "supervisingBcba");
  }
  // Rule 4: the first of 82, 234, 288, 135 that holds a BCBA; none: the typed supplier. A blank
  // supplier sends nothing (insert E): 131308 is left out, so a value written earlier stays.
  const role = SUPERVISING_BCBA_ROLES.find((name) => staffNames[name].length > 0);
  if (role) {
    return bcbaNamesWithSuffix(staffNames[role], role);
  }
  const supplier = supplierWithSuffix(dealProps?.ongoing_central_reach_provider_supplier);
  return supplier ? { value: supplier } : OMIT;
}

// Grad Permit Holder 136052 (rules 1 and 2): "<First> <Last> Grad Permit Holder" for each holder
// on 82; blank when no 82 BCBA is a holder.
export function gradPermitHolderValue(staffNames) {
  const supervising = staffNames?.supervisingBcba;
  if (!Array.isArray(supervising) || mixedGradPermitHolders(supervising)) {
    return OMIT;
  }
  const names = staffNamesInRole(gradPermitHolders(supervising));
  if (names.length === 0) {
    return { value: null };
  }
  if (names.some((name) => !name)) {
    return { ...OMIT, warning: namelessWarning("supervisingBcba") };
  }
  return { value: singleSpaced(names).map((name) => `${name} Grad Permit Holder`).join(", ") };
}

// Field 141233 (the referring provider's Medicaid ID and its state; CentralReach has one field for
// the pair). 12/04 Danny (D-2026-12-04-22): the state comes from the Case property
// referring_provider_medicaid_id_state (a two-letter code), not from the ID text.
// Format proposed, not confirmed (D-2026-12-04-06): "<ID> <ST>" when both are filled; the ID alone
// when the state is blank (what was sent before 12/04, so a Case with no state sends the same);
// the ID as stored when it already ends with that state code (compared in any case), so the state
// is never doubled; nothing when the ID is blank. If the format changes, change only this function.
export const REFERRING_PROVIDER_MEDICAID_ID_PROPERTY = "referring_provider_medicaid_id";
export const REFERRING_PROVIDER_MEDICAID_ID_STATE_PROPERTY = "referring_provider_medicaid_id_state";

export function medicaidIdWithState(medicaidId, stateCode) {
  const id = toTrimmedOrNull(medicaidId);
  const state = toTrimmedOrNull(stateCode);
  if (id === null || state === null) {
    return id;
  }
  if (id.toUpperCase().endsWith(state.toUpperCase())) {
    return id;
  }
  return `${id} ${state}`;
}

// C10 (item 6, O-17, Q-054): Care Coordinator 138851. The rule is shared with the BCBA field
// 140495 (B11) and lives in src/mappings/shared/careCoordinator.mjs: the record owner's first
// name, last name and email, one per line, a blank part skipped; a deactivated owner sends its
// name too (12/04); no owner (blank owner ID) is blank, which clears a value the integration
// wrote; an owner not read, or not returned by HubSpot for the ID, is left out with the warning
// care_coordinator_not_ready. Re-exported for clientSyncInputs.mjs.
export { careCoordinatorValue };

// CL1, row 4.19. The Case `location` stores the state name.
const STATE_LABELS = {
  "New York": CENTRAL_REACH_CLIENT_LABELS.NY_CLIENT,
  "New Jersey": CENTRAL_REACH_CLIENT_LABELS.NJ_CLIENT,
  Colorado: CENTRAL_REACH_CLIENT_LABELS.CO_CLIENT
};

// CL3, row 4.21. case_status stores Warm (shown as Active) or Cold (shown as Inactive).
const CASE_STATUS_LABELS = {
  Warm: CENTRAL_REACH_CLIENT_LABELS.ACTIVE_CLIENT,
  Cold: CENTRAL_REACH_CLIENT_LABELS.IN_ACTIVE_CLIENT
};

function ownLabel(labelsByStoredValue, storedValue) {
  const key = String(storedValue ?? "").trim();
  return Object.prototype.hasOwnProperty.call(labelsByStoredValue, key) ? labelsByStoredValue[key] : null;
}

// Rows 4.19 to 4.21. All Clients is the base label: always required, never managed (CL6).
// 12/04: the stage labels of the current dealstage (caseStageLabels.mjs) follow the main label.
// caseStatus: the case_status whose main label is sent (caseStageLabels.mjs rule 7: Paused and
// Discharged force In-Active Client; otherwise the Case's own case_status).
// sendsStaffingLabel: false on Paused, Discharged, Disqualified and Closed Lost (caseStageLabels.mjs
// rule 9, 12/11).
function requiredClientLabelIds(dealProps, stageLabelIds, caseStatus, sendsStaffingLabel) {
  const home = HOME_SERVICE_LOCATIONS.includes(toTrimmedOrNull(dealProps.specific_home_location))
    ? CENTRAL_REACH_CLIENT_LABELS.HOME
    : null;
  return [
    CENTRAL_REACH_CLIENT_LABELS.ALL_CLIENTS,
    ownLabel(STATE_LABELS, dealProps.location),
    home,
    ownLabel(CASE_STATUS_LABELS, caseStatus),
    ...stageLabelIds,
    // CL4: a staffing_status equal to one of the three label names; any other value: no label.
    sendsStaffingLabel ? ownLabel(CENTRAL_REACH_CLIENT_STAFFING_LABELS, dealProps.staffing_status) : null
  ].filter(Boolean);
}

// Every label the integration maps for a Case. One that is not required is removed (rule 5.6).
// The three remove-only IDs are the retired staffing labels: managed, never required. The stage
// label group (12/04) is managed, so a stage label the current stage does not call for is removed.
const CLIENT_MANAGED_LABEL_IDS = Object.freeze([
  CENTRAL_REACH_CLIENT_LABELS.NY_CLIENT,
  CENTRAL_REACH_CLIENT_LABELS.NJ_CLIENT,
  CENTRAL_REACH_CLIENT_LABELS.CO_CLIENT,
  CENTRAL_REACH_CLIENT_LABELS.HOME,
  CENTRAL_REACH_CLIENT_LABELS.ACTIVE_CLIENT,
  CENTRAL_REACH_CLIENT_LABELS.IN_ACTIVE_CLIENT,
  ...CASE_STAGE_LABEL_GROUP_IDS,
  ...Object.values(CENTRAL_REACH_CLIENT_STAFFING_LABELS),
  ...CENTRAL_REACH_REMOVE_ONLY_LABEL_IDS
]);

// 12/04 (caseStageLabels.mjs rule 6): a blank case_status leaves the main labels (Active Client,
// In-Active Client) and the stage-label group unmanaged, so a label of either the client holds is
// neither removed nor added in that sync, and a stage label never loses its main label.
const CASE_STATUS_LABEL_IDS = Object.freeze([
  CENTRAL_REACH_CLIENT_LABELS.ACTIVE_CLIENT,
  CENTRAL_REACH_CLIENT_LABELS.IN_ACTIVE_CLIENT,
  ...CASE_STAGE_LABEL_GROUP_IDS
]);
const CLIENT_MANAGED_LABEL_IDS_WHEN_CASE_STATUS_BLANK = Object.freeze(
  CLIENT_MANAGED_LABEL_IDS.filter((id) => !CASE_STATUS_LABEL_IDS.includes(id))
);

// 12/29: the staffing_status values that send no staffing label by decision (CL4).
const STAFFING_STATUS_WITHOUT_LABEL = [
  "Hot Lead",
  "Warm Lead",
  "Cold Lead",
  "Processing Leads",
  "Pending 97151 Services", // 12/30
  "Pending 97153 Services",
  "Starting 97153 Services"
];

// 12/29: the labels each property decides. A value the label rules do not know leaves them alone.
const CLIENT_LABEL_GROUPS = [
  { property: "location", known: Object.keys(STATE_LABELS), labelIds: Object.values(STATE_LABELS) },
  {
    property: "staffing_status",
    known: [...Object.keys(CENTRAL_REACH_CLIENT_STAFFING_LABELS), ...STAFFING_STATUS_WITHOUT_LABEL],
    labelIds: Object.values(CENTRAL_REACH_CLIENT_STAFFING_LABELS)
  }
];

// portalId is the worker's configured portal, passed in by the workflow.
function buildHubspotDealUrl(hsObjectId, portalId) {
  const dealId = String(hsObjectId || "").trim();
  if (!dealId || !String(portalId || "").trim()) {
    return null;
  }
  return `https://app.hubspot.com/contacts/${portalId}/record/${HUBSPOT_CASE_OBJECT_TYPE_ID}/${dealId}`;
}

// CONTRACT P.5 (a): labels. Every mapper returns two lists of CentralReach label IDs (rule 5.6).
//   requiredLabelIds  the labels the Case must hold now. All Clients is always in it.
//   managedLabelIds   every label the integration maps for a Case, required now or not: the
//                     state, Home, Active / Inactive and staffing labels (rows 4.19 to 4.21), the
//                     stage label group (12/04, caseStageLabels.mjs), and the remove-only IDs,
//                     which are never in requiredLabelIds. A blank case_status (rule 6) leaves
//                     Active / In-Active Client and the stage label group out of the list.
//   labelIds          the old name of requiredLabelIds, the same list. Old tests still read it.
// The worker reads requiredLabelIds and managedLabelIds and passes both to the label sender
// (contract (e) in src/lib/centralReachClient.mjs). Every ID in requiredLabelIds must be in
// CENTRAL_REACH_SENDABLE_LABEL_IDS (src/constants/centralReach.mjs).
//
// CONTRACT P.5 (b): staff names are an input. The mapper reads no association and calls no API.
// The worker (src/workflows/clientSyncWorkflow.mjs, row 4.14) reads them and passes them in.
//   staffNames  the staff on the Case by role:
//                 { initialAssessmentBcba, reEvaluationBcba, primaryBt1, primaryBt2,
//                   outgoingBt1, outgoingBt2, supervisingBcba, subBcba, outgoingSubBcba,
//                   outgoingSupervisingBcba }
//               The role names are those of staffingRoleAssociationTypeIds in src/lib/config.mjs.
//               Each role holds a list of { recordId, firstName, lastName }, one per staff record
//               in that role, and an empty list when nobody holds the role. Each supervisingBcba
//               entry also holds gradPermitHolder (true when its lba_licensure__ny is
//               "Grad Permit") and supervisors ([{ recordId, firstName, lastName }], its Grad
//               Permit Supervisor BCBAs; empty when none). The mapper builds the text for fields
//               131314, 144602, 131313 and 138092 (row 4.14), 131308 (C12) and 136052 (C13). A
//               staff record with neither a first nor a last name: that field's key is left out
//               and the answer's `warnings` list names the role ({ code, role, message }), never
//               a value. A Grad Permit holder with no supervisor leaves 131308 out with the
//               warning grad_permit_supervisor_missing.
//   careCoordinator  the Case owner (hubspot_owner_id) as the worker read it from the owners API
//               (Q-054): { firstName, lastName, email } (an active or archived owner), null when
//               the Case has no owner, or { notFound: true } when HubSpot returns no owner for
//               the ID. C10 sends 138851 as first name, last name and email, one per line ("\n"),
//               a blank part skipped. null sends a blank, which clears a value the integration
//               wrote. undefined (not read), { notFound: true } or an owner with all three blank
//               leaves 138851 out with the warning care_coordinator_not_ready ({ code, property,
//               status, message }), which names the reason, never a name or email.
//
// CONTRACT P.5 (c): an input that could not be read (rule 5.8) never becomes a blank.
//   omitFieldIds  CentralReach metadata field IDs whose input could not be read in this run, for
//                 example a staff field when the staff were not read. The mapper leaves those
//                 keys out of metadataValues, so the field is not sent. null or undefined: no field.
//   unreadableDateProperties (in the answer, rule 5.7)  the HubSpot date properties that are
//                 filled and are not a real date: the auth period start and end, the two ASD
//                 dates and the policy holder date of birth. An empty list when there is none.
//                 The mapper leaves that date's field out of metadataValues, so it is neither
//                 sent nor cleared; one unreadable auth date leaves the whole Auth Period out.
//                 Q8 (D-2026-12-09-18): the field is skipped, the rest of the record syncs; the
//                 answer's `warnings` holds { code: date_unreadable_skipped, property } and
//                 skippedFieldIds names the field ID left out (the worker keeps its saved hash).
//   unreadableValueProperties (in the answer, F-1)  the same for a filled input that is not a
//                 date and is not a value of its format (the C20 hours inputs: one bad input
//                 leaves the whole Total Assigned Hours out, never a partial sum). Same handling,
//                 with the warning code value_unreadable_skipped.
// What the worker must do for an omitted field (row 3.18): keep the field's saved hash in the
// link record as it was, and leave the field out of the changed fields. If the saved hash were
// dropped, a later blank in HubSpot would send no clear and CentralReach would keep the old value.
// The Case worker maps twice in one run: before the writes, and again after the confirm read.
// Both mappings get the same staffNames; each gets the careCoordinator of its own Case read's
// owner and the omitFieldIds built from that read (the list depends on the Case). If they
// differ, the two hashes differ and the run ends as "changed during the run" after the
// CentralReach writes.
// An input that is not passed at all (undefined) was not read either: the mapper leaves that
// input's fields out in the same way (a role missing from staffNames: that role's field). A failed
// association or staff name read is different: it stops the run in the worker and never reaches
// the mapper.
export function buildClientMetadata({ deal, portalId, staffNames, careCoordinator, omitFieldIds }) {
  const dealProps = deal?.properties || {};
  const staff = staffNameFields(staffNames);
  // Rule 5.7: reads one date property and notes it when it is filled and unreadable.
  const unreadableDateProperties = [];
  // F-1: a filled input that is not a value of its format (C20 hours). Not a date.
  const unreadableValueProperties = [];
  const dateOf = (property) => {
    const date = toMetadataDate(dealProps[property]);
    if (date === UNREADABLE) {
      unreadableDateProperties.push(property);
    }
    return date;
  };

  const metadataValues = {
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.ALLERGIES]: getKnownAllergies(dealProps),
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.MALADAPTIVE_BEHAVIORS]: toTrimmedOrNull(
      dealProps.maladaptive_behaviors__parentguardian
    ),
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.COMORBID_DIAGNOSIS]: toTrimmedOrNull(
      dealProps.does_your_child_have_any_other_comorbid_diagnoses_
    ),
    ...staff.fields,
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.WORK_SCHEDULE_1]: toTrimmedOrNull(
      dealProps.work_schedule_details
    ),
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.WORK_SCHEDULE_2]: toTrimmedOrNull(
      dealProps.btrbt_work_schedule_2_details
    ),
    // C19, row 4.5 (item 7, CF §9.3): the availability text alone, as CentralReach holds it. The
    // weekly hours are not appended (departs from guide line 360; guide note O-34).
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.CLIENT_AVAILABILITY]: toTrimmedOrNull(
      dealProps.finalized_client_service_hours_post_assessment
    ),
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.TOTAL_ASSIGNED_HOURS]: sumAssignedHours(
      dealProps,
      (property) => unreadableValueProperties.push(property)
    ),
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.APPROVED_AUTH_HOURS]: getApprovedAuthHours(dealProps),
    // The end-date property name is misspelled in HubSpot; the spelling is real.
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.AUTH_PERIOD]: getAuthPeriodValue(
      dateOf("ongoing_auth_period_start_date"),
      dateOf("ongoing_autrh_period_end_date")
    ),
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.SERVICE_LOCATION_ADDRESS]:
      getServiceLocationAddress(dealProps),
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.SERVICE_LOCATION_ADDRESS_2]:
      getServiceLocationAddress2(dealProps),
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.REFERRING_PHYSICIAN_MEDICAID_ID]: medicaidIdWithState(
      dealProps[REFERRING_PROVIDER_MEDICAID_ID_PROPERTY],
      dealProps[REFERRING_PROVIDER_MEDICAID_ID_STATE_PROPERTY]
    ),
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.DIAGNOSIS]: getDiagnosis(dealProps),
    // C34, row 4.12: both dates, each to its own field.
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.ASD_DIAGNOSIS_DATE]: dateOf(
      "most_recent_asd_diagnosis_date_1"
    ),
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.ASD_DIAGNOSIS_DATE_MEDICAID]: dateOf(
      "most_recent_asd_diagnosis_date_medicaid"
    ),
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.SEVERITY_LEVEL]: getSeverityLevel(dealProps),
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.IMPORTANT_INFORMATION_PARENT]: toTrimmedOrNull(
      dealProps.important_information
    ),
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.POLICY_HOLDER_NAME]: toTrimmedOrNull(
      dealProps.policy_holder_name
    ),
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.POLICY_HOLDER_DOB]: dateOf("phi__policy_holder_dob"),
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.CURRENT_INSURANCE]: optionOrOtherText(
      dealProps.insurance_primary,
      dealProps.insurance_1__other__summary
    ),
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.INSURANCE_ID]: toTrimmedOrNull(dealProps.insurance_id_1),
    // C30, row 4.10: the carrier, never n2_what_type_of_insurance.
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.SECONDARY_INSURANCE]: optionOrOtherText(
      dealProps.insurance_2,
      dealProps.insurance_2__other__summary
    ),
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.SECONDARY_INSURANCE_ID]: toTrimmedOrNull(
      dealProps.insurance_id_2
    ),
    // C36 (item 2): the value as stored; Other sends the "Referral - Other" text when filled.
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.REFERRAL_SOURCE]: optionOrOtherText(
      dealProps.referral_source,
      dealProps.referral_other
    ),
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.HUBSPOT_LINK_TO_CASE_RECORD]: buildHubspotDealUrl(
      dealProps.hs_object_id,
      portalId
    )
  };

  // C12 and C13 (items 9 and 10): Supervising BCBA 131308 and Grad Permit Holder 136052; C10
  // (item 6): Care Coordinator 138851. An omitted value leaves its key out; the worker's omit list
  // names the same field (gap c). C31 (12/30): the physician field is named in skippedFieldIds.
  const physician = getPhysicianCredentialsByInsuranceType(dealProps);
  const warnings = [...staff.warnings];
  for (const [fieldId, built] of [
    [
      CENTRAL_REACH_CLIENT_METADATA_FIELDS.SUPERVISING_BCBA,
      supervisingBcbaValue(staffNames, dealProps)
    ],
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.GRAD_PERMIT_HOLDER, gradPermitHolderValue(staffNames)],
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.CARE_COORDINATOR, careCoordinatorValue(careCoordinator)],
    [CENTRAL_REACH_CLIENT_METADATA_FIELDS.PHYSICIAN_CREDENTIALS, physician]
  ]) {
    if (built.warning) {
      warnings.push(built.warning);
    }
    if (!built.omit) {
      metadataValues[fieldId] = built.value;
    }
  }

  for (const fieldId of omitFieldIds ?? []) {
    delete metadataValues[fieldId];
  }
  // Rule 5.7: a field whose date (or C20 hours input) could not be read is not sent and not
  // cleared. Q8 (D-2026-12-09-18): the field is skipped with a warning (code and property, never
  // the value), and skippedFieldIds names it so the worker keeps its saved hash (row 3.18).
  const skippedFieldIds = physician.omit
    ? [CENTRAL_REACH_CLIENT_METADATA_FIELDS.PHYSICIAN_CREDENTIALS]
    : [];
  for (const [fieldId, value] of Object.entries(metadataValues)) {
    if (value === UNREADABLE) {
      delete metadataValues[fieldId];
      skippedFieldIds.push(Number(fieldId));
    }
  }
  for (const property of unreadableDateProperties) {
    warnings.push({ code: UNREADABLE_SKIP_WARNINGS.DATE, property });
  }
  for (const property of unreadableValueProperties) {
    warnings.push({ code: UNREADABLE_SKIP_WARNINGS.VALUE, property });
  }

  // 12/04 stage labels: a case_status that does not match the stage is logged, never overridden.
  // A blank case_status: the main labels and the stage-label group are neither sent nor managed.
  const stageLabels = stageLabelsFor(dealProps.dealstage, dealProps.case_status);
  if (stageLabels.warning) {
    warnings.push(stageLabels.warning);
  }
  const unmappedGroups = CLIENT_LABEL_GROUPS.filter(
    ({ property, known }) =>
      isUnmappedValue(dealProps[property], known) &&
      // Rule 9: on these stages no staffing label is held, whatever staffing_status says.
      !(property === "staffing_status" && stageLabels.sendsStaffingLabel === false)
  );
  warnings.push(...unmappedGroups.map(({ property }) => unmappedLabelValueWarning(property)));
  const leftAlone = [
    ...unmappedGroups.flatMap(({ labelIds }) => labelIds),
    ...(stageLabels.manageStageLabels === false ? CASE_STAGE_LABEL_GROUP_IDS : [])
  ];
  const requiredLabelIds = requiredClientLabelIds(
    dealProps,
    stageLabels.labelIds,
    stageLabels.mainCaseStatus ?? dealProps.case_status,
    stageLabels.sendsStaffingLabel !== false
  );
  return {
    requiredLabelIds,
    managedLabelIds: [
      ...(stageLabels.manageGroup ? CLIENT_MANAGED_LABEL_IDS : CLIENT_MANAGED_LABEL_IDS_WHEN_CASE_STATUS_BLANK)
    ].filter((id) => !leftAlone.includes(id)),
    labelIds: requiredLabelIds,
    metadataValues,
    unreadableDateProperties,
    unreadableValueProperties,
    skippedFieldIds,
    warnings
  };
}
