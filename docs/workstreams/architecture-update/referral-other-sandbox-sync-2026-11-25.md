# Referral - Other property sync, sandbox 52311591 (2026-11-25)

**Result: nothing changed.** The sync cannot be created through the API or the connector, and the existing property cannot be converted in place. It must be done by hand.

**Portal:** get_organization_details returned accountId 52311591, type SANDBOX, "Central Reach Integration Sandbox". No write was attempted.

**Current state (read via connector)**
- Deal `referral_other`, label "Referral - Other": type string. The description already says "Property sync from the Parent/Guardian Contact's Referral - Other (other___hear_about_us_)... do not edit on the Case." The connector does not show fieldType, group, created date or any sync or calculated flag. I could not confirm whether it is already a true sync or only described as one.
- Contact `other___hear_about_us_`, label "Referral - Other": exists, type string.
- Deal `referral_source`: has an "Other" option (value "Other").

**Docs findings**
- The Properties API docs (2026-09) list no property-sync field type. Only the calculation_equation field type is documented. The manage_custom_properties connector cannot create one either.
- HubSpot's knowledge base article "Create sync properties" describes UI creation only. It needs a Professional or Enterprise subscription. The article says nothing about converting an existing property, setting an internal name, or backfilling existing values.

**Hand steps for Zeke (sandbox only)**
1. Check first: Settings > Properties > Deal properties > Referral - Other. If the field type already shows "Property sync" from Contact, nothing is needed.
2. If it is a plain text property, I could not find a way to convert it. The likely path is to delete or archive it, then create a new one. That conflicts with this task's STOP rule, so I stopped.
3. To create the new one: Settings > Properties > Create property > Deal > fill in the label > Field type tab > Property sync > source Contact, property "Referral - Other" > choose which association labels or which contact (first or most recently created) > Create.
4. Keep the internal name `referral_other`. This is unverified. HubSpot normally generates the internal name from the label ("Referral - Other" should give `referral_other`), but it may not be editable for sync properties. If the old property is only archived, its name may block reuse. Check the result in the property details.

**Lost by deleting:** values on test Deals. They should refill from the Contact only if the sync backfills, which is unverified. I could not see workflow or list usage. Check "Used in" on the property before deleting.

**Unverified assumptions:** the connector shows no sync flag. Internal name control, backfill, and the sandbox's subscription tier for sync are unknown.
