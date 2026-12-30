// The hourly poller and the daily sweep. Both are safety checks behind the webhooks: they find
// records and queue their IDs; the workers decide what, if anything, is written.
//
// - Hourly poll, per object (Case, BT/RBT, BCBA): records that are linked, changed at or after
//   that object's saved checkpoint, oldest first. The checkpoint moves forward only after a whole
//   page was queued.
// - Daily sweep, in the first run at or after 08:00 UTC: every linked record. It catches values
//   that change with no edit.
// - 12/04 Zeke: "The workflow in hubspot that contains a webhook sending the event is what handles
//   the creates. The pollers are for back ups only." The BT/RBT and BCBA have no create branch in
//   the changed-since search any more. They are backup creates like the Case below: an unlinked
//   employee whose create signal may be set (12/22; EMPLOYEE_BACKUP_CREATE_FILTERS below) and whose hs_lastmodifieddate is at least EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES old
//   (config.mjs employeeBackupCreateSettings). The create gate box centralreach_creates_only
//   (12/11) is no longer searched. The worker checks the signal and the clock again.
// - 11/26 Zeke: the Case's changed-since search and its sweep branch find linked Cases.
// - 12/02 Zeke: the webhook creates a Case first; the poller and the sweep are a backup. They
//   queue an unlinked Case that reached Intake Complete (12/22) once its clock is at least the
//   waiting time old (config.mjs caseBackupCreateSettings): hourly, every Case whose clock passed
//   that age since the last run (pollBackupCreates); daily, every such Case whose
//   hs_lastmodifieddate is that old. The worker checks the clock again.
//   Production searches backup creates only with SYNC_BACKUP_CREATES_ENABLED = true
//   (syncEligibility.backupCreatesAreSearched).
// - With gates set, every search is limited to records where every gate property of the branch's
//   path is true (src/lib/syncEligibility.mjs gateProperties).
//   The Case searches leave out the four excluded stages. The worker checks each record again.
import { caseBackupCreateOf, employeeBackupCreateOf, getIntakePollerConfig } from "../lib/config.mjs";
import { safeLog } from "../lib/safeLog.mjs";
import { buildErrorLog } from "../lib/errors.mjs";
import { createHubSpotClient, searchObjectPage } from "../lib/hubspotClient.mjs";
import { HubSpotReadError } from "../lib/mappedState.mjs";
import { backupCreatesAreSearched, gateProperties } from "../lib/syncEligibility.mjs";
import {
  createStateClient,
  acquireLease,
  releaseLease,
  putState,
  getState
} from "../lib/cosmosState.mjs";
import {
  createServiceBusClient,
  sendClientSyncMessage,
  sendEmployeeSyncMessage
} from "../lib/serviceBusClient.mjs";
import {
  BCBA_CREATE_EMAIL_PROPERTY,
  BT_RBT_CREATE_CHECKPOINT_PROPERTY,
  BT_RBT_CREATE_CHECKPOINT_VALUES,
  CASE_CREATE_REACHED_PROPERTY,
  CASE_EXCLUDED_STAGE_IDS,
  EMPLOYEE_START_DATE_PROPERTIES,
  HUBSPOT_EMPLOYEE_TYPES
} from "../constants/hubspot.mjs";

// Cosmos keys. Every item ID starts with the portal ID.
const POLLER_LEASE_PK = "workflow:intake-poller";
const CHECKPOINT_PK = "poller:checkpoint";
const SWEEP_PK = "poller:sweep";
const NEVER_EXPIRES = -1;

// Hourly poll. HubSpot's search gives at most 200 records a page.
export const POLL_PAGE_SIZE = 100;
export const POLL_MAX_PAGES = 10;
const FIRST_RUN_LOOKBACK_MS = 60 * 60 * 1000;
// A change can take a few moments to show in HubSpot's search, so the checkpoint never comes
// closer to now than this.
const CHECKPOINT_GUARD_MS = 5 * 60 * 1000;

// Daily sweep. At 60 a minute, 3,000 messages are delivered before the next run of the hourly
// schedule. On a shorter schedule (INTAKE_POLLER_SCHEDULE) a sweep larger than the cap overlaps
// its own next run.
const SWEEP_START_HOUR_UTC = 8;
const SWEEP_PAGE_SIZE = 100;
export const SWEEP_MESSAGES_PER_MINUTE = 60;
export const SWEEP_MAX_MESSAGES_PER_RUN = 3000;

// HubSpot's CRM search refuses a filter group of more than six filters (VALIDATION_ERROR).
const HUBSPOT_MAX_FILTERS_PER_GROUP = 6;

const STATUS_PROPERTY = "last_sync_status";
const WAITING_STATUS = "waiting";

// Every message the poller sends says which portal it is for. The poller sends only through
// these two senders.
export function portalSenders(
  portalId,
  { sendClient = sendClientSyncMessage, sendEmployee = sendEmployeeSyncMessage } = {}
) {
  return {
    sendClient: (message) => sendClient({ ...message, portalId }),
    sendEmployee: (message) => sendEmployee({ ...message, portalId })
  };
}

// The three synced objects. `entryFilter` is only the search filter that finds records asking
// for a create; the create signal itself is decided in src/lib/syncEligibility.mjs. An object
// with `entryFilter: null` has no create branch in the changed-since search: since 12/04 none has
// (only the webhook creates). `backupCreateFilters` finds the backup creates: each entry is a list
// of filters that must all match, and a record that matches any entry is queued. `backupCreate`
// holds that object's waiting time and clock property (pollBackupCreates, the daily sweep).

// The searches for unlinked employees whose create signal may be set (12/22). The worker decides
// (employeeCreateSignalIsSet): a BCBA whose email is not a valid United Care one is queued and skipped.
const EMPLOYEE_BACKUP_CREATE_FILTERS = Object.freeze({
  [HUBSPOT_EMPLOYEE_TYPES.BCBA]: [
    [{ propertyName: BCBA_CREATE_EMAIL_PROPERTY, operator: "HAS_PROPERTY" }]
  ],
  [HUBSPOT_EMPLOYEE_TYPES.BT_RBT]: EMPLOYEE_START_DATE_PROPERTIES[HUBSPOT_EMPLOYEE_TYPES.BT_RBT].map(
    (startDate) => [
      {
        propertyName: BT_RBT_CREATE_CHECKPOINT_PROPERTY,
        operator: "IN",
        values: [...BT_RBT_CREATE_CHECKPOINT_VALUES]
      },
      { propertyName: startDate, operator: "HAS_PROPERTY" }
    ]
  )
});

export function pollerEntities(config, { sendClient, sendEmployee } = {}) {
  const employee = (employeeType, objectTypeId) => ({
    key: employeeType,
    objectTypeId,
    idProperty: config.hubspot.employeeIdProperty,
    stageFilters: [],
    // 12/04 Zeke: no create branch; the creates are backup creates (hs_lastmodifieddate clock).
    entryFilter: null,
    backupCreateFilters: EMPLOYEE_BACKUP_CREATE_FILTERS[employeeType],
    backupCreate: employeeBackupCreateOf(config.sync),
    pollSource: "employeePoller",
    send: (recordId, message) =>
      sendEmployee({ workflow: "employeeSync", employeeType, recordId, ...message })
  });
  return [
    {
      key: "client",
      objectTypeId: "deals",
      idProperty: config.hubspot.crContactIdProperty,
      stageFilters: [
        { propertyName: "dealstage", operator: "NOT_IN", values: CASE_EXCLUDED_STAGE_IDS }
      ],
      // 11/26 Zeke: no create branch in the Case's changed-since search. 12/02 Zeke: the Case's
      // creates are searched as backup creates instead (pollBackupCreates, the daily sweep).
      entryFilter: null,
      backupCreateFilters: [
        [{ propertyName: CASE_CREATE_REACHED_PROPERTY, operator: "HAS_PROPERTY" }]
      ],
      backupCreate: caseBackupCreateOf(config.sync),
      pollSource: "intakePoller",
      send: (recordId, message) => sendClient({ workflow: "clientSync", dealId: recordId, ...message })
    },
    employee(HUBSPOT_EMPLOYEE_TYPES.BT_RBT, config.hubspot.btRbtObjectTypeId),
    employee(HUBSPOT_EMPLOYEE_TYPES.BCBA, config.hubspot.bcbaObjectTypeId)
  ];
}

// HubSpot ORs the filter groups and ANDs the filters inside one. So each branch { gates, filter }
// becomes a group: every gate property of its own path (item 24: linked → update path, unlinked
// → create path; with the record gate set it is on both, gateProperties), the Case stage
// exclusion, the shared filters and the branch filter. "EQ true" matches only the value the
// worker's check accepts (isTestRecord), so a record the worker would skip is not queued.
// HubSpot allows six filters in a group (HUBSPOT_MAX_FILTERS_PER_GROUP). Only the Case block
// search with two gates on a path (the record gate and the update gate) and a record ID to page
// after would need seven; that search leaves out the stage exclusion. The gates are never left
// out, and the worker skips an excluded stage itself (excluded_stage: no CentralReach call, no
// HubSpot write). A Case backup create group (record gate, stage, Intake Complete reached, no CR
// ID, clock, record ID to page after) is exactly six.
// An exact repeat of a filter in the same group is sent once (no group has one today).
// 12/29: `exist` adds the exist_in_central_reach filter. A create needs it false. The update path needs
// it marked, true or false: linked and false is a create that got its CR ID and then failed, before
// HubSpot's own check ticked the box. The worker finishes it while its update grant is due and skips
// any other record that is false. One filter for both keeps the sweep within HubSpot's 18 filters a
// search. With it a group can pass six, so the filters the
// worker checks itself are left out in this order until it fits: the stage exclusion, then the CR ID
// filter of a create, then the exist filter of an update. The path gates and the exist filter of a
// create are never left out.
export function buildFilterGroups({ entity, branches, shared, exist = null, stageFilters = entity.stageFilters }) {
  return branches.map(({ gates, filter, create = false }) => {
    const existFilters = exist
      ? [
          create
            ? { propertyName: exist, operator: "EQ", value: "false" }
            : { propertyName: exist, operator: "HAS_PROPERTY" }
        ]
      : [];
    const own = [filter].flat();
    const filters = withoutRepeats([
      ...gates.map((gate) => ({ propertyName: gate, operator: "EQ", value: "true" })),
      ...existFilters,
      ...stageFilters,
      ...shared,
      ...own
    ]);
    if (!exist) {
      return { filters };
    }
    const leaveOut = [
      ...stageFilters,
      ...(create ? own.filter(({ operator }) => operator === "NOT_HAS_PROPERTY") : existFilters)
    ];
    while (filters.length > HUBSPOT_MAX_FILTERS_PER_GROUP && leaveOut.length > 0) {
      const next = JSON.stringify(leaveOut.shift());
      const at = filters.findIndex((item) => JSON.stringify(item) === next);
      if (at >= 0) {
        filters.splice(at, 1);
      }
    }
    return { filters };
  });
}

function withoutRepeats(filters) {
  const seen = new Set();
  return filters.filter((filter) => {
    const key = JSON.stringify(filter);
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

// The branches of a backup create search: each create signal, no CR ID, and each clock filter.
export function backupCreateBranches({ entity, gates, clockFilters }) {
  const unlinked = { propertyName: entity.idProperty, operator: "NOT_HAS_PROPERTY" };
  return clockFilters.flatMap((clockFilter) =>
    entity.backupCreateFilters.map((signal) => ({
      gates: gates.create,
      create: true,
      filter: [...signal, unlinked, clockFilter]
    }))
  );
}

const linkedFilter = (entity) => ({ propertyName: entity.idProperty, operator: "HAS_PROPERTY" });

// An answer the poller cannot use is a failed read (rule 5.8): the object stops, its place is
// kept, and the next run tries again. It is never read as "nothing there".
function recordIdOf(record) {
  const id = String(record?.id ?? "").trim();
  if (!id) {
    throw new HubSpotReadError("search:record-id");
  }
  return id;
}

function modifiedMsOf(record) {
  const modifiedMs = Date.parse(record?.properties?.hs_lastmodifieddate || "");
  if (!Number.isFinite(modifiedMs)) {
    throw new HubSpotReadError("search:hs_lastmodifieddate");
  }
  return modifiedMs;
}

// HubSpot says there is more, but gave no record to go on from.
function requireRecords(page) {
  if (page.results.length === 0 && page.nextAfter) {
    throw new HubSpotReadError("search:empty-page");
  }
}

// The last record ID of a page that is paged by record ID. It must lie after the ID the page was
// asked to start after, or the next search would be the same one again.
function lastIdAfter(page, afterId) {
  const lastId = recordIdOf(page.results.at(-1));
  if (afterId && !(Number(lastId) > Number(afterId))) {
    throw new HubSpotReadError("search:record-order");
  }
  return lastId;
}

// Queues one object's changed records. A failed search or a failed send throws: the checkpoint
// then stays at the last page that was queued in full.
async function pollEntity({
  entity,
  portalId,
  gates,
  nowMs,
  searchPage,
  readState,
  saveState,
  onQueued
}) {
  const key = { pk: CHECKPOINT_PK, id: `${portalId}:${entity.key}` };
  const saveCheckpoint = (checkpointMs) =>
    saveState({
      ...key,
      type: "poller-checkpoint",
      ttlSeconds: NEVER_EXPIRES,
      data: { checkpoint: new Date(checkpointMs).toISOString() }
    });

  let checkpointMs = Date.parse((await readState(key))?.data?.checkpoint ?? "");
  if (!Number.isFinite(checkpointMs)) {
    // First run: start one hour back, and save that start, so the place is kept even when
    // this run finds nothing or fails.
    checkpointMs = nowMs - FIRST_RUN_LOOKBACK_MS;
    await saveCheckpoint(checkpointMs);
  }

  const moveCheckpoint = async (toMs) => {
    if (toMs > checkpointMs) {
      checkpointMs = toMs;
      await saveCheckpoint(checkpointMs);
    }
  };

  const timestampFilter = (operator, ms) => ({
    propertyName: "hs_lastmodifieddate",
    operator,
    value: new Date(ms).toISOString()
  });
  const branches = [
    { gates: gates.update, filter: linkedFilter(entity) },
    ...(entity.entryFilter ? [{ gates: gates.create, filter: entity.entryFilter }] : [])
  ];
  // The stage exclusion is left out only when a group would pass HubSpot's limit with it.
  const fitsWithStage = (shared) =>
    branches.every(
      ({ gates: branchGates }) =>
        branchGates.length + entity.stageFilters.length + shared.length + 1 <=
        HUBSPOT_MAX_FILTERS_PER_GROUP
    );
  const search = (shared, sortProperty) =>
    searchPage({
      objectTypeId: entity.objectTypeId,
      filterGroups: buildFilterGroups({
        entity,
        branches,
        shared,
        exist: gates.exist,
        stageFilters: fitsWithStage(shared) ? entity.stageFilters : []
      }),
      sorts: [{ propertyName: sortProperty, direction: "ASCENDING" }],
      properties: ["hs_object_id", "hs_lastmodifieddate"],
      limit: POLL_PAGE_SIZE
    });
  const enqueuedAt = new Date(nowMs).toISOString();
  const queuePage = async (page) => {
    for (const record of page.results) {
      await entity.send(recordIdOf(record), {
        source: entity.pollSource,
        hsLastModifiedDate: record.properties.hs_lastmodifieddate,
        enqueuedAt
      });
      onQueued();
    }
  };

  // Every record that changed in exactly this millisecond, paged by record ID. A record that is
  // written to meanwhile leaves the block and is found later under its new timestamp; the
  // records behind it keep their place. Returns the number of pages read.
  const queueBlock = async (blockMs) => {
    let afterId = null;
    for (let blockPages = 1; ; blockPages += 1) {
      const page = await search(
        [
          timestampFilter("GTE", blockMs),
          timestampFilter("LTE", blockMs),
          ...(afterId ? [{ propertyName: "hs_object_id", operator: "GT", value: afterId }] : [])
        ],
        "hs_object_id"
      );
      requireRecords(page);
      page.results.forEach(modifiedMsOf);
      const lastId = page.results.length > 0 ? lastIdAfter(page, afterId) : afterId;
      await queuePage(page);
      if (!page.nextAfter) {
        return blockPages;
      }
      afterId = lastId;
    }
  };

  // How the next page is asked for. HubSpot's paging cursor is a position in the sorted list,
  // and the list is not frozen between two requests: a record that is written to while the
  // poller pages moves to the end, every record behind it moves one place up, and the cursor
  // would step over one of them. So the cursor is never used. The next page is a new search
  // "at or after" the last timestamp that was queued (the records that share that timestamp are
  // queued a second time, which is harmless). A page that holds one timestamp only cannot move
  // on that way, so that block is paged by record ID, and the search goes on after it.
  let sinceMs = checkpointMs;
  let pages = 0;
  let capMs = null;
  for (;;) {
    const page = await search([timestampFilter("GTE", sinceMs)], "hs_lastmodifieddate");
    pages += 1;
    requireRecords(page);
    const modified = page.results.map(modifiedMsOf);
    // Oldest first, and nothing older than the search asked for. Anything else would send the
    // next search backwards.
    if (modified.length > 0 && (modified[0] < sinceMs || modified.at(-1) < modified[0])) {
      throw new HubSpotReadError("search:record-order");
    }
    await queuePage(page);

    const guardMs = nowMs - CHECKPOINT_GUARD_MS;
    if (!page.nextAfter) {
      // The search is at its end: everything HubSpot shows was queued. The checkpoint moves to
      // five minutes ago, so the newest record is not queued again at every run.
      await moveCheckpoint(guardMs);
      break;
    }

    // The page is queued. The checkpoint moves to the earlier of its last timestamp and five
    // minutes ago, and never backwards.
    const firstMs = modified[0];
    const lastMs = modified.at(-1);
    await moveCheckpoint(Math.min(lastMs, guardMs));

    if (firstMs === lastMs) {
      pages += await queueBlock(lastMs);
      sinceMs = lastMs + 1;
      await moveCheckpoint(Math.min(sinceMs, guardMs));
    } else {
      sinceMs = lastMs;
    }

    if (pages >= POLL_MAX_PAGES) {
      // The page cap. If it fell inside a block of records with one timestamp, keep paging
      // until the timestamp changes; the rest waits for the next run.
      capMs ??= lastMs;
      if (lastMs > capMs) {
        break;
      }
    }
  }
}

// 12/02 Zeke: the hourly backup create of the Case; from 12/04 also of the BT/RBT and BCBA (Send
// to Credentialing then; 12/22: backupCreateFilters; its own waiting time, hs_lastmodifieddate as the
// only clock). Queues every unlinked record with its create signal whose clock passed the waiting
// time since the last run: the clock property (Case: the date Intake Complete was entered) in the
// window, or hs_lastmodifieddate in the window (a Case edited since; hs_lastmodifieddate is never earlier than the stamp, so every Case it
// finds is due too). The window runs from the end of the last window queued in full to now minus
// the waiting time, and has its own checkpoint: a failure here keeps its place and never holds
// up the Case's changed-since search. A window is fixed in the past, so a record can only leave it
// (any edit moves hs_lastmodifieddate out); it is paged by record ID to its end.
async function pollBackupCreates({
  entity,
  portalId,
  gates,
  nowMs,
  searchPage,
  readState,
  saveState,
  onQueued
}) {
  const { backupCreate } = entity;
  const key = { pk: CHECKPOINT_PK, id: `${portalId}:${entity.key}-backup-create` };
  const saveCheckpoint = (checkpointMs) =>
    saveState({
      ...key,
      type: "poller-checkpoint",
      ttlSeconds: NEVER_EXPIRES,
      data: { checkpoint: new Date(checkpointMs).toISOString() }
    });
  const toMs = nowMs - backupCreate.waitMs;
  let fromMs = Date.parse((await readState(key))?.data?.checkpoint ?? "");
  if (!Number.isFinite(fromMs)) {
    // First run: one hour back, saved first, so a failed first run keeps its window.
    fromMs = toMs - FIRST_RUN_LOOKBACK_MS;
    await saveCheckpoint(fromMs);
  }
  if (fromMs > toMs) {
    // The waiting time grew since the last run: those Cases were searched already.
    return;
  }
  const between = (propertyName) => ({
    propertyName,
    operator: "BETWEEN",
    value: new Date(fromMs).toISOString(),
    highValue: new Date(toMs).toISOString()
  });
  const branches = backupCreateBranches({
    entity,
    gates,
    clockFilters: [
      ...(backupCreate.clockProperty ? [backupCreate.clockProperty] : []),
      "hs_lastmodifieddate"
    ].map(between)
  });
  const enqueuedAt = new Date(nowMs).toISOString();

  let afterId = null;
  for (;;) {
    const shared = afterId ? [{ propertyName: "hs_object_id", operator: "GT", value: afterId }] : [];
    const fits = branches.every(
      ({ gates: branchGates, filter }) =>
        branchGates.length + entity.stageFilters.length + shared.length + filter.length <=
        HUBSPOT_MAX_FILTERS_PER_GROUP
    );
    const page = await searchPage({
      objectTypeId: entity.objectTypeId,
      filterGroups: buildFilterGroups({
        entity,
        branches,
        shared,
        exist: gates.exist,
        stageFilters: fits ? entity.stageFilters : []
      }),
      sorts: [{ propertyName: "hs_object_id", direction: "ASCENDING" }],
      properties: ["hs_object_id", "hs_lastmodifieddate"],
      limit: POLL_PAGE_SIZE
    });
    requireRecords(page);
    const lastId = page.results.length > 0 ? lastIdAfter(page, afterId) : afterId;
    for (const record of page.results) {
      await entity.send(recordIdOf(record), {
        source: entity.pollSource,
        hsLastModifiedDate: record.properties?.hs_lastmodifieddate ?? undefined,
        enqueuedAt
      });
      onQueued();
    }
    if (!page.nextAfter) {
      break;
    }
    afterId = lastId;
  }

  await saveCheckpoint(toMs);
}

// The sweep of one day: its UTC date, whether every object is finished, and per object the last
// record ID of the last page that was queued in full. One item per portal, never expiring.
async function loadSweep({ portalId, day, readState }) {
  const saved = (await readState({ pk: SWEEP_PK, id: `${portalId}:daily` }))?.data;
  return saved?.day === day ? saved : { day, done: false, entities: {} };
}

// Queues every linked record, and every backup create when they are searched, once a day.
// A run that stops early (a failure, or the cap per run) leaves the sweep unfinished, and the
// next hourly run goes on after the last page that was queued in full.
async function runDailySweep({
  entities,
  portalId,
  gates,
  searchBackupCreates,
  nowMs,
  searchPage,
  readState,
  saveState,
  onEntityError
}) {
  const result = { ran: false, done: false, queued: 0 };
  const now = new Date(nowMs);
  if (now.getUTCHours() < SWEEP_START_HOUR_UTC) {
    return result;
  }
  const sweep = await loadSweep({ portalId, day: now.toISOString().slice(0, 10), readState });
  result.done = sweep.done;
  if (sweep.done) {
    return result;
  }
  result.ran = true;

  const isFinished = (entity) => sweep.entities[entity.key]?.finished === true;
  // `done` is the marker of the day. It is true only once every object was queued to its end.
  const saveSweep = () => {
    sweep.done = entities.every(isFinished);
    return saveState({
      pk: SWEEP_PK,
      id: `${portalId}:daily`,
      type: "poller-sweep",
      ttlSeconds: NEVER_EXPIRES,
      data: sweep
    });
  };
  const enqueuedAt = now.toISOString();

  for (const entity of entities) {
    const progress = (sweep.entities[entity.key] ??= { afterId: null, finished: false });
    try {
      while (!progress.finished && result.queued < SWEEP_MAX_MESSAGES_PER_RUN) {
        // Paged by record ID, not by HubSpot's cursor, so the place survives until the next hour.
        // The waiting branch and the backup create branch are on the create path's gates (the
        // record gate). The backup create branch is there only when backupCreatesAreSearched.
        // The Case (12/02 Zeke) and, from 12/04, the BT/RBT and BCBA have a backup create branch
        // instead: the create signal (12/22, backupCreateFilters) and
        // hs_lastmodifieddate at least that object's waiting time old, and no CR ID (12/15: a
        // linked record is never searched as a create; it is in the first branch, on its own gate).
        const page = await searchPage({
          objectTypeId: entity.objectTypeId,
          filterGroups: buildFilterGroups({
            entity,
            branches: [
              { gates: gates.update, filter: linkedFilter(entity) },
              ...(gates.create.length > 0 && entity.entryFilter
                ? [
                    {
                      gates: gates.create,
                      create: true,
                      filter: { propertyName: STATUS_PROPERTY, operator: "EQ", value: WAITING_STATUS }
                    }
                  ]
                : []),
              ...(searchBackupCreates
                ? backupCreateBranches({
                    entity,
                    gates,
                    clockFilters: [
                      {
                        propertyName: "hs_lastmodifieddate",
                        operator: "LTE",
                        value: new Date(nowMs - entity.backupCreate.waitMs).toISOString()
                      }
                    ]
                  })
                : [])
            ],
            exist: gates.exist,
            shared: progress.afterId
              ? [{ propertyName: "hs_object_id", operator: "GT", value: progress.afterId }]
              : []
          }),
          sorts: [{ propertyName: "hs_object_id", direction: "ASCENDING" }],
          properties: ["hs_object_id"],
          limit: Math.min(SWEEP_PAGE_SIZE, SWEEP_MAX_MESSAGES_PER_RUN - result.queued)
        });

        requireRecords(page);
        const lastId =
          page.results.length > 0 ? lastIdAfter(page, progress.afterId) : progress.afterId;

        for (const record of page.results) {
          // Spread with scheduled delivery: the first 60 go out now, the next 60 a minute later.
          const delayMinutes = Math.floor(result.queued / SWEEP_MESSAGES_PER_MINUTE);
          await entity.send(recordIdOf(record), {
            source: "dailySweep",
            enqueuedAt,
            ...(delayMinutes > 0
              ? { scheduledEnqueueTimeUtc: new Date(nowMs + delayMinutes * 60 * 1000) }
              : {})
          });
          result.queued += 1;
        }

        progress.afterId = lastId;
        progress.finished = !page.nextAfter;
        await saveSweep();
      }
    } catch (error) {
      onEntityError("dailySweep", entity, error);
    }
  }

  result.done = sweep.done;
  return result;
}

export async function runIntakePollerWorkflow(context, dependencies = {}) {
  void context;
  const config = (dependencies.getConfig || getIntakePollerConfig)();
  (dependencies.createHubSpotClient || createHubSpotClient)(config);
  (dependencies.createStateClient || createStateClient)(config);
  (dependencies.createServiceBusClient || createServiceBusClient)(config);
  const searchPage = dependencies.searchObjectPage || searchObjectPage;
  const readState = dependencies.getState || getState;
  const saveState = dependencies.putState || putState;
  const claimLock = dependencies.acquireLease || acquireLease;
  const unlock = dependencies.releaseLease || releaseLease;
  const logger = dependencies.safeLog || safeLog;
  const nowMs = (dependencies.now || Date.now)();

  const portalId = config.hubspot.hubspotPortalId;
  const gates = gateProperties(config.sync);
  const searchBackupCreates = backupCreatesAreSearched(config.sync);
  const entities = pollerEntities(config, portalSenders(config.hubspot.hubspotPortalId));

  const summary = {
    leaseAcquired: false,
    poll: { client: 0, bt_rbt: 0, bcba: 0 },
    sweep: { ran: false, done: false, queued: 0 },
    messagesEnqueued: 0,
    errorsCount: 0
  };

  // One poller run at a time per portal.
  const leaseKey = { pk: POLLER_LEASE_PK, id: `${portalId}:active-lease` };
  const lease = await claimLock({ ...leaseKey, ttlSeconds: config.ttl.leaseTtlSeconds });
  summary.leaseAcquired = Boolean(lease);
  if (!lease) {
    logger("info", "Intake poller skipped; active lease exists.");
    return summary;
  }

  // One object's failure is logged and counted. It does not stop the other objects.
  const onEntityError = (stage, entity, error) => {
    summary.errorsCount += 1;
    logger(
      "error",
      "Poller failed for one object. The next run goes on from the last page that was queued in full.",
      buildErrorLog({ workflow: "intakePoller", stage: `${stage}:${entity.key}`, error })
    );
  };
  const shared = { portalId, gates, nowMs, searchPage, readState, saveState };

  try {
    for (const entity of entities) {
      const onQueued = () => {
        summary.poll[entity.key] += 1;
      };
      try {
        await pollEntity({ entity, ...shared, onQueued });
      } catch (error) {
        onEntityError("poll", entity, error);
      }
      // Never on the create signal alone (12/15). Production has no record gate, so there it runs only
      // with SYNC_BACKUP_CREATES_ENABLED = true, on exist_in_central_reach = false; off, only the
      // HubSpot create workflows start a create.
      if (searchBackupCreates) {
        try {
          await pollBackupCreates({ entity, ...shared, onQueued });
        } catch (error) {
          onEntityError("pollBackupCreate", entity, error);
        }
      }
    }

    try {
      summary.sweep = await runDailySweep({
        entities,
        ...shared,
        searchBackupCreates,
        onEntityError
      });
    } catch (error) {
      summary.errorsCount += 1;
      logger(
        "error",
        "Daily sweep failed. It runs again in the next hourly run.",
        buildErrorLog({ workflow: "intakePoller", stage: "dailySweep", error })
      );
    }

    summary.messagesEnqueued =
      summary.poll.client + summary.poll.bt_rbt + summary.poll.bcba + summary.sweep.queued;
    return summary;
  } finally {
    try {
      await unlock({ ...leaseKey, etag: lease.etag });
    } catch (error) {
      logger(
        "error",
        "Failed releasing intake lease.",
        buildErrorLog({ workflow: "intakePoller", stage: "releaseLease", error })
      );
      summary.errorsCount += 1;
    }
  }
}
