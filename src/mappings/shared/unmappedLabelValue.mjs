// 12/29: a filled HubSpot value the label rules do not know (a new or renamed option). The labels
// that property decides are left as CentralReach holds them, not removed. Property name only, never
// the value (BR21).
export const UNMAPPED_LABEL_VALUE = "unmapped_label_value";

export function unmappedLabelValueWarning(property) {
  return {
    code: UNMAPPED_LABEL_VALUE,
    property,
    message: `${property} holds a value the label rules do not know; the labels it decides are left as CentralReach holds them.`
  };
}

export function isUnmappedValue(value, knownValues) {
  const text = String(value ?? "").trim();
  return text !== "" && !knownValues.includes(text);
}
