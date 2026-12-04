// O-17 (Zeke 2026-11-25, batch 3 item 11, 11.a, 11.b, A): the Care Coordinator rule shared by the
// Case (Client Meta 138851, C10) and the BCBA (Employee Meta 140495, B11). Spec: A4.3 and A4.7
// items 1 to 3, 5, 16 and 17 of docs/workstreams/architecture-update/batch3-verification-2026-11-25.md.
// Q-054 (Zeke 2026-12-02): the source is the record owner (hubspot_owner_id, owners API), passed to
// the mappers as careCoordinator; the value format is unchanged.
// Every test runs the real mappers; the PUT body test uses the fake CentralReach HTTP adapter.
import test from "node:test";
import assert from "node:assert/strict";
import {
  CENTRAL_REACH_CLIENT_METADATA_FIELDS,
  CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS,
  CENTRAL_REACH_METADATA_FIELD_TYPES
} from "../../constants/centralReach.mjs";
import { HUBSPOT_EMPLOYEE_TYPES } from "../../constants/hubspot.mjs";
// The metadata sender is the same for clients and employees (PUT /contacts/{id}/metadata/{field}).
import { updateClientMetadata } from "../../lib/centralReachClient.mjs";
import { buildClientMetadata } from "../../mappings/client/buildClientMetadata.mjs";
import { CASE_PROPERTIES } from "../../mappings/client/clientProperties.mjs";
import { buildEmployeePayload } from "../../mappings/employees/buildEmployeePayload.mjs";
import {
  BCBA_PROPERTIES,
  employeeRequestProperties,
  knownMetadataFieldIds
} from "../../mappings/employees/employeeProperties.mjs";
import {
  CARE_COORDINATOR_OWNER_PROPERTY,
  COORDINATOR_LINE_SEPARATOR,
  careCoordinatorValue
} from "../../mappings/shared/careCoordinator.mjs";
import { expectedTriggerProperties } from "../../../scripts/check-triggers.mjs";
import { fakeCentralReach } from "./stage2Fakes.mjs";

const CASE_FIELD = CENTRAL_REACH_CLIENT_METADATA_FIELDS.CARE_COORDINATOR;
const BCBA_FIELD = CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.BCBA_CARE_COORDINATOR;
const CONFIG = { hubspot: { hubspotPortalId: "52311591", bcbaObjectTypeId: "2-72890322", btRbtObjectTypeId: "2-1" } };

// Each object maps the same owner input to its own field.
const SIDES = [
  {
    id: "C10",
    label: "Case 138851",
    fieldId: CASE_FIELD,
    map: (careCoordinator) =>
      buildClientMetadata({ deal: { properties: { hs_object_id: "777" } }, careCoordinator })
  },
  {
    id: "B11",
    label: "BCBA 140495",
    fieldId: BCBA_FIELD,
    map: (careCoordinator) =>
      buildEmployeePayload({
        employeeType: HUBSPOT_EMPLOYEE_TYPES.BCBA,
        config: CONFIG,
        record: { id: "9001", properties: { hs_object_id: "9001" } },
        careCoordinator
      })
  }
];

// The owner as getOwnerById returns it.
const owner = (firstName, lastName, email) => ({ firstName, lastName, email });
const EMAIL = "ann.lee@example.com";
const NOT_READY = Symbol("left out");

// The A4.3 examples table, with the owner as the source. The last column: the value sent (null:
// a blank, which clears a value the integration wrote), or NOT_READY with the reason the warning
// names. 12/04 Zeke: no owner, or a deactivated one (null), clears; not read (undefined) is left out.
const EXAMPLES = [
  [owner("Ann", "Lee", EMAIL), `Ann\nLee\n${EMAIL}`],
  [owner("  Ann ", " Lee  ", ` ${EMAIL} `), `Ann\nLee\n${EMAIL}`],
  [owner("Mary  Ann", "Lee", EMAIL), `Mary Ann\nLee\n${EMAIL}`],
  [owner("Ann\nMarie", "Lee", ""), "Ann Marie\nLee"],
  [owner("", "Lee", EMAIL), `Lee\n${EMAIL}`],
  [owner("Ann", " ", EMAIL), `Ann\n${EMAIL}`],
  [owner("Ann", "Lee", null), "Ann\nLee"],
  [owner(null, "", EMAIL), EMAIL],
  [owner("Ann", "", ""), "Ann"],
  [owner(" ", "", null), [NOT_READY, "owner_incomplete"]],
  [{}, [NOT_READY, "owner_incomplete"]],
  [null, null],
  [undefined, [NOT_READY, "owner_not_read"]]
];

for (const side of SIDES) {
  test(`[${side.id}] ${side.label}: every row of the A4.3 examples table, read from the owner, gives exactly the result shown`, () => {
    for (const [careCoordinator, expected] of EXAMPLES) {
      const label = JSON.stringify(careCoordinator ?? String(careCoordinator));
      const mapped = side.map(careCoordinator);
      const coordinatorWarnings = mapped.warnings.filter(
        (warning) => warning.code === "care_coordinator_not_ready"
      );
      if (Array.isArray(expected) && expected[0] === NOT_READY) {
        assert.equal(Object.hasOwn(mapped.metadataValues, side.fieldId), false, label);
        assert.deepEqual(
          coordinatorWarnings.map(({ property, status }) => [property, status]),
          [["hubspot_owner_id", expected[1]]],
          label
        );
        const text = JSON.stringify(coordinatorWarnings);
        assert.equal(/Ann|Lee|Marie|example\.com/.test(text), false, label);
      } else {
        assert.equal(Object.hasOwn(mapped.metadataValues, side.fieldId), true, label);
        assert.equal(mapped.metadataValues[side.fieldId], expected, label);
        assert.deepEqual(coordinatorWarnings, [], label);
      }
    }
  });

  test(`[${side.id}] ${side.label}: every blank or filled combination of the three parts: no leading, trailing or double line break, no CR, one line per filled part`, () => {
    const options = [null, "", "  ", "Ann", " Mary \t Ann\r\n"];
    for (const first of options) {
      for (const last of options) {
        for (const email of [...options, ` ${EMAIL}\n`]) {
          const filled = [first, last, email].filter((part) => part !== null && part.trim() !== "").length;
          const mapped = side.map(owner(first, last, email));
          const label = JSON.stringify([first, last, email]);
          if (filled === 0) {
            assert.equal(Object.hasOwn(mapped.metadataValues, side.fieldId), false, label);
            continue;
          }
          const value = mapped.metadataValues[side.fieldId];
          assert.equal(value.startsWith("\n") || value.endsWith("\n"), false, label);
          assert.equal(value.includes("\n\n"), false, label);
          assert.equal(value.includes("\r"), false, label);
          assert.equal(value.split(COORDINATOR_LINE_SEPARATOR).length, filled, label);
        }
      }
    }
  });

  // 12/04 Zeke (replaces the Q-054 interim "no owner is left out, nothing is cleared").
  test(`[${side.id}] ${side.label}: no owner (null, a blank hubspot_owner_id) is sent as a blank with no warning, so a value the integration wrote is cleared`, () => {
    const mapped = side.map(null);
    assert.equal(Object.hasOwn(mapped.metadataValues, side.fieldId), true);
    assert.equal(mapped.metadataValues[side.fieldId], null);
    assert.deepEqual(
      mapped.warnings.filter((warning) => warning.code === "care_coordinator_not_ready"),
      []
    );
  });

  // 12/04 Zeke: "only update the Care Coordinator based on what's read from hubspot".
  test(`[${side.id}][12/04] ${side.label}: an owner ID HubSpot returns no owner for ({ notFound: true }) is left out with the warning care_coordinator_not_ready (owner_not_found), never a clear`, () => {
    const mapped = side.map({ notFound: true });
    assert.equal(Object.hasOwn(mapped.metadataValues, side.fieldId), false);
    assert.deepEqual(
      mapped.warnings
        .filter((warning) => warning.code === "care_coordinator_not_ready")
        .map(({ property, status }) => [property, status]),
      [["hubspot_owner_id", "owner_not_found"]]
    );
  });
}

test("[C10][B11] one shared rule: the line separator is LF only, the source is hubspot_owner_id, and the lines are the owner's first name, last name, email in that order", () => {
  assert.equal(COORDINATOR_LINE_SEPARATOR, "\n");
  assert.equal(CARE_COORDINATOR_OWNER_PROPERTY, "hubspot_owner_id");
  assert.deepEqual(careCoordinatorValue(owner("Ann", "Lee", EMAIL)), { value: `Ann\nLee\n${EMAIL}` });
  // The email is sent as stored: not lowercased, not format-checked.
  assert.equal(careCoordinatorValue(owner("ann", "LEE", "Ann.Lee@Example.COM")).value, "ann\nLEE\nAnn.Lee@Example.COM");
  assert.equal(careCoordinatorValue(owner("Ann", "Lee", "not-an-email")).value, "Ann\nLee\nnot-an-email");
});

test("[C10][B11] 138851 and 140495 are Input fields: the three-line value is sent as { inputValue } with the inner LF kept, never as textAreaValue", async () => {
  assert.equal(CENTRAL_REACH_METADATA_FIELD_TYPES[CASE_FIELD], "Input");
  assert.equal(CENTRAL_REACH_METADATA_FIELD_TYPES[BCBA_FIELD], "Input");
  const value = `Ann\nLee\n${EMAIL}`;
  const cr = fakeCentralReach();
  assert.equal((await updateClientMetadata("2001", { [CASE_FIELD]: value }, {})).failedCount, 0);
  assert.equal((await updateClientMetadata("5002", { [BCBA_FIELD]: value }, {})).failedCount, 0);
  const bodyFor = (fieldId) =>
    cr.calls.find((call) => call.method === "PUT" && call.url.endsWith(`/metadata/${fieldId}`)).body;
  assert.deepEqual(bodyFor(CASE_FIELD), { inputValue: value });
  assert.deepEqual(bodyFor(BCBA_FIELD), { inputValue: value });
});

test("[B11] the BT/RBT never carries 140495: not in its known fields, not in its payload, and hubspot_owner_id is not requested", () => {
  const btRbt = HUBSPOT_EMPLOYEE_TYPES.BT_RBT;
  assert.equal(knownMetadataFieldIds(btRbt).includes(BCBA_FIELD), false);
  assert.equal(knownMetadataFieldIds(HUBSPOT_EMPLOYEE_TYPES.BCBA).includes(BCBA_FIELD), true);
  assert.equal(employeeRequestProperties(btRbt).includes(CARE_COORDINATOR_OWNER_PROPERTY), false);
  const mapped = buildEmployeePayload({
    employeeType: btRbt,
    config: CONFIG,
    record: { id: "9002", properties: { hs_object_id: "9002", hubspot_owner_id: "77" } },
    careCoordinator: owner("Ann", "Lee", EMAIL)
  });
  assert.equal(Object.hasOwn(mapped.metadataValues, BCBA_FIELD), false);
  assert.equal(JSON.stringify(mapped).includes(EMAIL), false);
});

test("[C10][B11] the check-triggers expected lists hold hubspot_owner_id for the Case and the BCBA, not for the BT/RBT, and none of the old coordinator properties", () => {
  const expected = expectedTriggerProperties();
  assert.equal(CASE_PROPERTIES.mapped.includes(CARE_COORDINATOR_OWNER_PROPERTY), true);
  assert.equal(BCBA_PROPERTIES.mapped.includes(CARE_COORDINATOR_OWNER_PROPERTY), true);
  assert.equal(expected.case.includes(CARE_COORDINATOR_OWNER_PROPERTY), true);
  assert.equal(expected.bcba.includes(CARE_COORDINATOR_OWNER_PROPERTY), true);
  assert.equal(expected.btRbt.includes(CARE_COORDINATOR_OWNER_PROPERTY), false);
  for (const property of [
    "care_coordinator_first_name",
    "care_coordinator_last_name",
    "care_coordinator_email",
    "coordinator_export_status"
  ]) {
    for (const list of [expected.case, expected.bcba, expected.btRbt]) {
      assert.equal(list.includes(property), false, property);
    }
  }
});
