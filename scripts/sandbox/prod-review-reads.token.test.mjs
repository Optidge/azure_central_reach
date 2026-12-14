// Offline checks that scripts/sandbox/prod-review-reads.mjs (the PRODUCTION read script) never prints any piece
// of HUBSPOT_PRIVATE_APP_TOKEN_PROD, and that its requests and GET-only guard are unchanged. Fake tokens only,
// in fake .env files under a temp folder. No credentials, no network: fetch is stubbed in every child process.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const SCRIPT = new URL("./prod-review-reads.mjs", import.meta.url).pathname;
const KEY = "HUBSPOT_PRIVATE_APP_TOKEN_PROD";
const PRODUCTION = "50317927";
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
// A temp folder with a fake .env holding `line` (plus a neighbour key, as in a real file).
const envDir = (line) => {
  const dir = mkdtempSync(join(tmpdir(), "prod-review-reads-token-"));
  writeFileSync(join(dir, "fake.env"), `# fake values for a test\nOTHER_KEY=abc\n${line}\nLAST_KEY=xyz\n`);
  return dir;
};
// Runs `prod-review-reads.mjs fake.env --workday-ids 1234567` in `dir` with a preloaded fetch stub. `reply` is
// the source of an (url, options, n) => response function; every request is logged to requests.jsonl.
const runProd = (dir, reply, envFile = "fake.env") => {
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
  const run = spawnSync(process.execPath, ["--import", pathToFileURL(preload).href, SCRIPT, envFile, "--workday-ids", "1234567"],
    { cwd: dir, encoding: "utf8" });
  const requests = existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [];
  return { ...run, output: `${run.stdout}${run.stderr}`, requests };
};
const PROD_REPLY = `(url) => url.endsWith("/account-info/v3/details")
  ? { status: 200, ok: true, json: async () => ({ portalId: ${PRODUCTION} }) }
  : { status: 200, ok: true, json: async () => ({ total: 0, results: [] }) }`;
const noPiece = (run, token, name = "") => {
  assert.equal(run.status, 1, name);
  assert.deepEqual(leaked(token, run.output), [], `${name}: no piece of the token in the process output`);
  assert.doesNotMatch(run.output, /\n\s+at /, `${name}: no stack printed`);
};

test("[token] prod: a bad token (unquoted or quoted in the .env) stops before fetch, naming the variable only", () => {
  const cases = {};
  for (const [name, token] of Object.entries(BAD_TOKENS)) {
    cases[`quoted, ${name}`] = [token, `${KEY}="${token}"`];
    // Unquoted, a trailing newline is the normal end of the line, so that case is the good-token test.
    if (name !== "trailing newline") cases[`unquoted, ${name}`] = [token, `${KEY}=${token}`];
  }
  cases["unquoted, inner space"] = [FAKE_TOKEN, `${KEY}=pat-na1-qzxjqzxj ${FAKE_TOKEN.slice(17)}`];
  cases["unclosed quote"] = [FAKE_TOKEN, `${KEY}="${FAKE_TOKEN}`];
  // Before the change this form sent the token with a quote left on its end; now it is refused, not sent.
  cases["quoted with trailing spaces"] = [FAKE_TOKEN, `${KEY}='${FAKE_TOKEN}'  `];
  for (const [name, [token, line]] of Object.entries(cases)) {
    const run = runProd(envDir(line), PROD_REPLY);
    assert.match(run.stderr, new RegExp(`^${KEY} (not loaded\\. Nothing was called\\.|has a character outside a bearer token .* Nothing was called\\.)\\n$`), name);
    assert.equal(run.requests.length, 0, `${name}: fetch not called`);
    noPiece(run, token, name);
  }
});

test("[token] prod: an unreadable .env path stops before fetch", () => {
  const run = runProd(envDir(`${KEY}=${FAKE_TOKEN}`), PROD_REPLY, "missing.env");
  assert.equal(run.stderr, `${KEY} not loaded. Nothing was called.\n`);
  assert.equal(run.requests.length, 0);
  noPiece(run, FAKE_TOKEN);
});

test("[token] prod: a fetch error that quotes the header stops with a fixed line, no message or cause passed on", () => {
  const reply = `() => { throw new TypeError(${JSON.stringify(`Headers.append: "Bearer ${FAKE_TOKEN}" is an invalid header value.`)},
    { cause: new Error(${JSON.stringify(`Bearer ${FAKE_TOKEN}`)}) }); }`;
  const run = runProd(envDir(`${KEY}=${FAKE_TOKEN}`), reply);
  assert.equal(run.stderr, "STOPPED: GET /account-info/v3/details got no answer (network, proxy or token format).\n");
  noPiece(run, FAKE_TOKEN);
});

test("[token] prod: HTTP 401 / 403 is reported by status only; a body that echoes part of the token is dropped", () => {
  for (const status of [401, 403]) {
    const body = JSON.stringify({ message: `bad token ${FAKE_TOKEN.slice(0, 20)}`, portalId: FAKE_TOKEN.slice(0, 20) });
    const reply = `() => ({ status: ${status}, ok: false, json: async () => JSON.parse(${JSON.stringify(body)}) })`;
    const run = runProd(envDir(`${KEY}=${FAKE_TOKEN}`), reply);
    assert.equal(run.stderr, `STOPPED: portal unknown (HTTP ${status}).\n`, String(status));
    noPiece(run, FAKE_TOKEN, String(status));
  }
});

test("[token] prod: a 2xx body that is not JSON and starts with the token is not quoted", () => {
  const reply = `() => ({ status: 200, ok: true, json: async () => JSON.parse(${JSON.stringify(`${FAKE_TOKEN} not json`)}) })`;
  const run = runProd(envDir(`${KEY}=${FAKE_TOKEN}`), reply);
  assert.equal(run.stderr, "STOPPED: portal unknown (HTTP 200).\n");
  noPiece(run, FAKE_TOKEN);
});

test("[token] prod: an unexpected top-level error is one fixed line: no message, stack or cause", () => {
  const reply = `() => ({ get status() { throw new TypeError(${JSON.stringify(FAKE_TOKEN)}, { cause: new Error(${JSON.stringify(FAKE_TOKEN)}) }); }, ok: true, json: async () => ({}) })`;
  const run = runProd(envDir(`${KEY}=${FAKE_TOKEN}`), reply);
  assert.equal(run.stderr, "STOPPED: an unexpected error (not printed: it could quote the token or an answer).\n");
  noPiece(run, FAKE_TOKEN);
});

test("[token] prod: a good token (plain, quoted or exported) is sent unchanged; requests stay GET / count-only search", () => {
  const search = (obj) => ({
    url: `https://api.hubapi.com/crm/v3/objects/${obj}/search`,
    options: {
      method: "POST",
      headers: { Authorization: `Bearer ${FAKE_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ filterGroups: [{ filters: [{ propertyName: "workday_id", operator: "EQ", value: "1234567" }] }], limit: 1, properties: ["hs_object_id"] })
    }
  });
  const expected = [
    { url: "https://api.hubapi.com/account-info/v3/details", options: { method: "GET", headers: { Authorization: `Bearer ${FAKE_TOKEN}`, "Content-Type": "application/json" } } },
    search("2-48354212"),
    search("2-48354559")
  ];
  for (const line of [`${KEY}=${FAKE_TOKEN}`, `${KEY}="${FAKE_TOKEN}"`, `export ${KEY}='${FAKE_TOKEN}'`, `${KEY} = ${FAKE_TOKEN}  `]) {
    const run = runProd(envDir(line), PROD_REPLY);
    assert.equal(run.status, 0, `${line}: ${run.stderr}`);
    assert.match(run.stdout, /No production holder for any value\./);
    assert.deepEqual(run.requests, expected, "same requests as before the change");
    assert.deepEqual(leaked(FAKE_TOKEN, run.output), []);
  }
});
