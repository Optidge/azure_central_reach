// Offline checks that scripts/sandbox/hubspot-429-burst.mjs never prints or throws any piece of the HubSpot
// token (the create-test-records.mjs pattern). Fake tokens only. No credentials, no network: fetch is stubbed
// in every child process, and each child runs in its own temp folder with its own fake local.settings.json.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { SANDBOX_PORTAL } from "./e2e-plan.mjs";

const SCRIPT = new URL("./hubspot-429-burst.mjs", import.meta.url).pathname;
const ACCOUNT_URL = "https://api.hubapi.com/account-info/v3/details";
const FAKE_TOKEN = "pat-na1-qzxjqzxj-kvwkvwkv-jqzxjqzx-wkvwkvwkvwkv";
const BAD_TOKENS = {
  "inner CR": "pat-na1-qzxjqzxj-kvwk\rvwkv-jqzxjqzx-wkvwkvwkvwkv",
  "inner LF": "pat-na1-qzxjqzxj-kvwk\nvwkv-jqzxjqzx-wkvwkvwkvwkv",
  "inner NUL": "pat-na1-qzxjqzxj-kvwk\0vwkv-jqzxjqzx-wkvwkvwkvwkv",
  "trailing newline": `${FAKE_TOKEN}\n`
};
// Every 5-character piece of the token (split at the bad character) that appears in `text`.
const leaked = (token, text) => token.split(/[\r\n\0]/).flatMap((part) =>
  Array.from({ length: Math.max(part.length - 4, 0) }, (_, i) => part.slice(i, i + 5))).filter((w) => text.includes(w));
const settingsDir = (token, raw) => {
  const dir = mkdtempSync(join(tmpdir(), "hubspot-429-burst-token-"));
  writeFileSync(join(dir, "local.settings.json"), raw ?? JSON.stringify({ Values: { HUBSPOT_PRIVATE_APP_TOKEN: token } }));
  return dir;
};
// Runs `hubspot-429-burst.mjs --run --count 1` in `dir` with a preloaded fetch stub. `reply` is the source of
// an (url, options, n) => response function; every request is logged to requests.jsonl in `dir`.
const runBurst = (dir, reply) => {
  const preload = join(dir, "fetch-stub.mjs");
  const log = join(dir, "requests.jsonl");
  writeFileSync(preload, `import { appendFileSync } from "node:fs";
const reply = ${reply};
let n = 0;
globalThis.fetch = async (url, options) => {
  appendFileSync(${JSON.stringify(log)}, JSON.stringify({ url: String(url), options }) + "\\n");
  n += 1;
  return reply(url, options, n);
};
`);
  const run = spawnSync(process.execPath, ["--import", pathToFileURL(preload).href, SCRIPT, "--run", "--count", "1"],
    { cwd: dir, encoding: "utf8" });
  const requests = existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [];
  return { ...run, output: `${run.stdout}${run.stderr}`, requests };
};
const SANDBOX_REPLY = `(url, options, n) => n === 1
  ? { status: 200, ok: true, json: async () => ({ portalId: ${JSON.stringify(SANDBOX_PORTAL)}, accountType: "SANDBOX" }) }
  : { status: 429, ok: false, headers: { get: (h) => (h === "retry-after" ? "10" : null) } }`;
const noPiece = (run, token, name = "") => {
  assert.equal(run.status, 1, name);
  assert.deepEqual(leaked(token, run.output), [], `${name}: no piece of the token in the process output`);
  assert.doesNotMatch(run.output, /\n\s+at /, `${name}: no stack printed`);
};

test("[token] burst: a bad token stops before fetch; the output names the variable only", () => {
  for (const [name, token] of Object.entries(BAD_TOKENS)) {
    const run = runBurst(settingsDir(token), SANDBOX_REPLY);
    assert.match(run.stderr, /^Stopped: HUBSPOT_PRIVATE_APP_TOKEN in local.settings.json has a character outside a bearer token/, name);
    assert.equal(run.requests.length, 0, `${name}: fetch not called`);
    noPiece(run, token, name);
  }
});

test("[token] burst: a malformed local.settings.json stops with a plain message that quotes none of the file", () => {
  const run = runBurst(settingsDir(null, `{ "Values": { "HUBSPOT_PRIVATE_APP_TOKEN": ${FAKE_TOKEN} } }`), SANDBOX_REPLY);
  assert.match(run.stderr, /^Stopped: local.settings.json could not be read as JSON \(run from the repo root\)\./);
  assert.equal(run.requests.length, 0);
  noPiece(run, FAKE_TOKEN);
});

test("[token] burst: a fetch error that quotes the header stops with a fixed line, no message or cause passed on", () => {
  const reply = `() => { throw new TypeError(${JSON.stringify(`Headers.append: "Bearer ${FAKE_TOKEN}" is an invalid header value.`)},
    { cause: new Error(${JSON.stringify(`Bearer ${FAKE_TOKEN}`)}) }); }`;
  const run = runBurst(settingsDir(FAKE_TOKEN), reply);
  assert.match(run.stderr, /^Stopped: The sandbox portal check got no readable answer \(network, proxy, token format or body\)\. Stopped\./);
  noPiece(run, FAKE_TOKEN);
});

test("[token] burst: a 2xx body that is not JSON and starts with the token is not quoted", () => {
  const reply = `() => ({ status: 200, ok: true, json: async () => JSON.parse(${JSON.stringify(`${FAKE_TOKEN} not json`)}) })`;
  const run = runBurst(settingsDir(FAKE_TOKEN), reply);
  assert.match(run.stderr, /^Stopped: The sandbox portal check got no readable answer/);
  noPiece(run, FAKE_TOKEN);
});

test("[token] burst: HTTP 401 / 403 is reported by status only, never the body", () => {
  for (const status of [401, 403]) {
    const body = JSON.stringify({ message: `bad token ${FAKE_TOKEN.slice(0, 20)}`, portalId: FAKE_TOKEN.slice(0, 20) });
    const reply = `() => ({ status: ${status}, ok: false, json: async () => JSON.parse(${JSON.stringify(body)}) })`;
    const run = runBurst(settingsDir(FAKE_TOKEN), reply);
    assert.equal(run.stderr, `Stopped: The sandbox portal check got HTTP ${status}. Stopped.\n`, String(status));
    noPiece(run, FAKE_TOKEN, String(status));
  }
});

test("[token] burst: an unexpected error is one fixed line: no message, stack or cause", () => {
  // The burst answer's headers.get throws an error that quotes the token (outside the script's own stops).
  const reply = `(url, options, n) => n === 1
    ? { status: 200, ok: true, json: async () => ({ portalId: ${JSON.stringify(SANDBOX_PORTAL)}, accountType: "SANDBOX" }) }
    : { status: 429, ok: false, headers: { get: () => { throw new TypeError(${JSON.stringify(FAKE_TOKEN)}, { cause: new Error(${JSON.stringify(FAKE_TOKEN)}) }); } } }`;
  const run = runBurst(settingsDir(FAKE_TOKEN), reply);
  assert.equal(run.stderr, "Stopped: an unexpected error (not printed: it could quote the token or an answer).\n");
  noPiece(run, FAKE_TOKEN);
});

test("[token] burst: a good token is sent unchanged (same GET, same header) and the run completes", () => {
  const run = runBurst(settingsDir(FAKE_TOKEN), SANDBOX_REPLY);
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /429 answers 1; largest Retry-After 10 s/);
  assert.equal(run.requests.length, 2, "the portal check and one burst GET");
  for (const r of run.requests) {
    assert.equal(r.url, ACCOUNT_URL);
    assert.deepEqual(r.options, { headers: { Authorization: `Bearer ${FAKE_TOKEN}` } }, "request unchanged: GET, one header");
  }
  assert.deepEqual(leaked(FAKE_TOKEN, run.output), []);
});
