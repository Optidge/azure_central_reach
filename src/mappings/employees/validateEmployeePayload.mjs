import { missingRequiredField } from "../../constants/syncReasons.mjs";

function blank(value) {
  return String(value ?? "").trim() === "";
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value ?? "").trim());
}

// linked: an update checks names only. A create also checks the primary email and, from 12/04,
// the date of birth (no placeholder; mirrors the client create, validateClientPayload). Blank ->
// error is the team's proposal on Zeke's assumption ("Assume moving forward, any employees in
// HubSpot that are not in CentralReach will have a date of birth value."), not his words.
// dateOfBirthRequired: false when the create can send the placeholder date (owner 12/30).
// emailField and dateOfBirthField are the HubSpot property names that supplied the values.
export function validateEmployeePayload(
  payload,
  { linked = false, emailField = "email", dateOfBirthField = "dob", dateOfBirthRequired = true } = {}
) {
  if (!payload || typeof payload !== "object") {
    return { isValid: false, missing: [], errors: ["Payload must be an object"] };
  }

  const missing = [];
  if (blank(payload.firstName)) {
    missing.push("first_name");
  }
  if (blank(payload.lastName)) {
    missing.push("last_name");
  }
  if (!linked) {
    const email = String(payload.primaryEmail ?? "").trim();
    if (!email || !isValidEmail(email)) {
      missing.push(emailField);
    }
    if (dateOfBirthRequired && blank(payload.dateOfBirth)) {
      missing.push(dateOfBirthField);
    }
  }

  return {
    isValid: missing.length === 0,
    missing,
    errors: missing.map((name) => missingRequiredField(name))
  };
}
