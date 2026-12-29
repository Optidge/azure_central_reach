import test from "node:test";
import assert from "node:assert/strict";
import { HUBSPOT_EMPLOYEE_TYPES } from "../../constants/hubspot.mjs";
import { createOrUpdateEmployee, getEmployeeContactForm } from "../../lib/centralReachClient.mjs";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import { employeeWorkflowDeps, fakeCentralReach } from "./stage2Fakes.mjs";
import { linkedBcba, linkedBt, setup } from "./stage3WorkerFakes.mjs";

const { BT_RBT, BCBA } = HUBSPOT_EMPLOYEE_TYPES;

test("unsupported employee type has no contact form", () => {
  assert.equal(getEmployeeContactForm("unknown"), null);
});

// 12/29 (Zeke; replaces row 5.13 and decision 17): the integration's own forms, set by the
// integration on every employee create. workStates are the mapper's codes (contract P.5 (d)). A New
// Jersey BCBA gets BCBA NY. Several states: no form, the create waits for a selection.
const FORMS = [
  [BT_RBT, ["NY"], "CentralReach Integration Behavior Technician NY"],
  [BT_RBT, ["CO"], "CentralReach Integration RBT CO"],
  [BT_RBT, ["NJ"], "CentralReach Integration RBT NJ"],
  [BCBA, ["NY"], "CentralReach Integration BCBA NY"],
  [BCBA, ["CO"], "CentralReach Integration BCBA CO"],
  [BCBA, ["NJ"], "CentralReach Integration BCBA NY"]
];

test("[T1][B1][12/29] the contact form follows the employee type and the work states", () => {
  for (const [type, workStates, form] of FORMS) {
    assert.equal(getEmployeeContactForm(type, workStates), form, `${type} ${workStates}`);
  }
});

test("[T1][B1][12/29] no work state or several: no contact form", () => {
  for (const type of [BT_RBT, BCBA]) {
    for (const none of [[], undefined, null, ["NY", "CO"], ["NJ", "NY"], ["CO", "NJ", "NY"]]) {
      assert.equal(getEmployeeContactForm(type, none), null, type);
    }
  }
});

function createEmployee(employeeType, workStates) {
  return createOrUpdateEmployee({
    payload: {
      externalSystemId: "HS1",
      firstName: "Alex",
      lastName: "Rivera",
      primaryEmail: "alex@example.com",
      dateOfBirth: "1990-10-20"
    },
    employeeType,
    workStates,
    existingContactId: null,
    allowEmployeeCreate: true,
    putOnlyMode: false
  });
}

test("[T1][B1][12/29] an employee is created with its form, and workStates is never sent", async () => {
  for (const [type, workStates, form] of FORMS) {
    const cr = fakeCentralReach();
    assert.equal((await createEmployee(type, workStates)).operation, "create");
    const post = cr.calls.find((call) => call.name === "POST /contacts/employee");
    assert.equal(post.body.ContactForm, form);
    assert.equal(Object.hasOwn(post.body, "workStates"), false);
  }
});

// BT-113 ([GER-REQ] L337): the form is set on a create only. An employee update PUT never
// carries it, so it cannot change the form of a profile staff already hold.
const hasContactForm = (body) =>
  Object.keys(body ?? {}).some((key) => key.toLowerCase() === "contactform");

test("[T1][B1][5.13] an employee update never carries ContactForm: a linked Colorado BT/RBT and a linked BCBA get PUTs without it", async () => {
  for (const [employeeType, recordId, linked] of [
    [BT_RBT, "HS1", linkedBt],
    [BCBA, "HS2", linkedBcba]
  ]) {
    const { cr } = setup();
    const record = linked(cr, { location: "Colorado" });
    const run = () =>
      runEmployeeSyncWorkflow(
        { recordId, employeeType, source: "hubspotWorkflow" },
        { ...employeeWorkflowDeps({ record }), labelReadBackDelayMs: 0 }
      );
    assert.equal((await run()).operation, "update", employeeType);
    record.properties.last_name = "Changed";
    assert.equal((await run()).operation, "update", employeeType);

    const puts = cr.calls.filter((call) => call.name === "PUT /contacts/employee/{id}");
    assert.equal(puts.length, 2, employeeType);
    assert.equal(puts[1].body.lastName, "Changed", employeeType);
    for (const put of puts) {
      assert.equal(hasContactForm(put.body), false, employeeType);
    }
    assert.equal(cr.count("POST /contacts/employee"), 0, employeeType);
  }
});
