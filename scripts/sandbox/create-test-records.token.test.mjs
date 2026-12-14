// Offline checks that scripts/sandbox/create-test-records.mjs never prints or throws any piece of the HubSpot
// token (the stage-walk.mjs E2 pattern). Fake tokens only. No credentials, no network: fetch is stubbed in this
// process and in every child process. Picked up by `npm test`.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

// The script reads its run files under E2E_ROUNDS_DIR: point it at an empty folder first.
process.env.E2E_ROUNDS_DIR = mkdtempSync(join(tmpdir(), "create-test-records-token-"));
const S = await import("./create-test-records.mjs");
const SCRIPT = new URL("./create-test-records.mjs", import.meta.url).pathname;
const ACCOUNT_PATH = "/account-info/v3/details";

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
  const dir = mkdtempSync(join(tmpdir(), "create-test-records-token-"));
  writeFileSync(join(dir, "local.settings.json"), raw ?? JSON.stringify({ Values: { HUBSPOT_PRIVATE_APP_TOKEN: token } }));
  return dir;
};
// Runs `create-test-records.mjs --census` (read-only; its first call is the portal check) in `dir`, with a
// preloaded fetch stub. Default stub: never reaches the network, reports a call on stderr.
const runScript = (dir, stub = 'globalThis.fetch = () => { process.stderr.write("FETCH-CALLED\\n"); throw new TypeError("network refused in the test"); };') => {
  const preload = join(dir, "fetch-stub.mjs");
  writeFileSync(preload, `${stub}\n`);
  const run = spawnSync(process.execPath, ["--import", pathToFileURL(preload).href, SCRIPT, "--census"],
    { cwd: dir, env: { ...process.env, E2E_ROUNDS_DIR: dir }, encoding: "utf8" });
  return { ...run, output: `${run.stdout}${run.stderr}` };
};
// Runs fn with cwd = dir and fetch = stub, restoring both after.
async function inDir(dir, stub, fn) {
  const cwd = process.cwd();
  const realFetch = globalThis.fetch;
  globalThis.fetch = stub;
  process.chdir(dir);
  try {
    await fn();
  } finally {
    process.chdir(cwd);
    globalThis.fetch = realFetch;
  }
}

test("[token] the check refuses CR, LF, NUL, whitespace and other characters, naming the variable only", () => {
  assert.equal(S.hubspotTokenProblem(FAKE_TOKEN), null);
  assert.equal(S.hubspotTokenProblem("abc.DEF_123~+/x=="), null, "RFC 6750 b64token characters");
  assert.match(S.hubspotTokenProblem(undefined), /HUBSPOT_PRIVATE_APP_TOKEN is not in local.settings.json/);
  assert.match(S.hubspotTokenProblem(""), /is not in/);
  const others = { ...BAD_TOKENS, space: "pat-na1 qzxjqzxj", tab: "pat-na1\tqzxjqzxj", "zero-width space": "pat-na1​qzxjqzxj", quote: 'pat-"qzxjqzxj', number: 12345 };
  for (const [name, token] of Object.entries(others)) {
    const problem = S.hubspotTokenProblem(token);
    assert.match(problem, /^HUBSPOT_PRIVATE_APP_TOKEN in local.settings.json has a character outside a bearer token/, name);
    assert.deepEqual(leaked(String(token), problem), [], `${name}: no piece of the token in the message`);
  }
});

test("[token] a bad token stops the process before fetch; its output holds no piece of the token", () => {
  for (const [name, token] of Object.entries(BAD_TOKENS)) {
    const run = runScript(settingsDir(token));
    assert.equal(run.status, 1, name);
    assert.match(run.stderr, /^Stopped: HUBSPOT_PRIVATE_APP_TOKEN in local.settings.json has a character outside a bearer token/, name);
    assert.doesNotMatch(run.output, /FETCH-CALLED/, `${name}: fetch not called`);
    assert.deepEqual(leaked(token, run.output), [], `${name}: no piece of the token in the process output`);
  }
});

test("[token] a malformed local.settings.json stops with a plain message that quotes none of the file", async () => {
  const dir = settingsDir(null, `{ "Values": { "HUBSPOT_PRIVATE_APP_TOKEN": ${FAKE_TOKEN} } }`);
  const run = runScript(dir);
  assert.equal(run.status, 1);
  assert.match(run.stderr, /^Stopped: local.settings.json could not be read as JSON \(run from the repo root\)\./);
  assert.doesNotMatch(run.output, /FETCH-CALLED/);
  assert.deepEqual(leaked(FAKE_TOKEN, run.output), []);
  let fetches = 0;
  await inDir(dir, () => { fetches += 1; throw new Error("network refused in the test"); }, async () => {
    await assert.rejects(S.hs("GET", ACCOUNT_PATH), (e) => {
      assert.equal(e.message, "local.settings.json could not be read as JSON (run from the repo root).");
      assert.equal(e.cause, undefined);
      assert.deepEqual(leaked(FAKE_TOKEN, `${e.message}${e.stack}`), []);
      return true;
    });
  });
  assert.equal(fetches, 0);
});

test("[token] a bad token is refused in-process before fetch: message, stack and cause hold no piece of it", async () => {
  let fetches = 0;
  for (const [name, token] of Object.entries(BAD_TOKENS)) {
    await inDir(settingsDir(token), () => { fetches += 1; throw new Error("network refused in the test"); }, async () => {
      await assert.rejects(S.hs("GET", ACCOUNT_PATH), (e) => {
        assert.match(e.message, /HUBSPOT_PRIVATE_APP_TOKEN in local.settings.json has a character outside/, name);
        assert.equal(e.cause, undefined);
        assert.deepEqual(leaked(token, `${e.message}${e.stack}`), [], `${name}: no piece of the token in the error`);
        return true;
      });
    });
  }
  assert.equal(fetches, 0);
});

test("[token] a fetch error that quotes the header stops the process with no piece of the token", () => {
  const stub = `const t = ${JSON.stringify(FAKE_TOKEN)};
globalThis.fetch = async () => { throw new TypeError(\`Headers.append: "Bearer \${t}" is an invalid header value.\`, { cause: new Error(\`Bearer \${t}\`) }); };`;
  const run = runScript(settingsDir(FAKE_TOKEN), stub);
  assert.equal(run.status, 1);
  assert.match(run.stderr, /^Stopped: GET \/account-info\/v3\/details got no answer \(network, proxy or token format\)\./);
  assert.deepEqual(leaked(FAKE_TOKEN, run.output), []);
});

test("[token] a good token is sent unchanged; fetch, body-read, HTTP-error and non-JSON errors quote no piece of it", async () => {
  // Runs after the bad-token tests: the script keeps the first good token it loads.
  const sent = [];
  const reply = (status, body) => ({ status, ok: status >= 200 && status < 300, text: async () => body });
  let next = () => reply(200, '{"portalId":1,"accountType":"STANDARD"}');
  await inDir(settingsDir(FAKE_TOKEN), async (url, options) => { sent.push({ url, options }); return next(); }, async () => {
    assert.deepEqual(await S.hs("GET", ACCOUNT_PATH), { portalId: 1, accountType: "STANDARD" });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].url, `https://api.hubapi.com${ACCOUNT_PATH}`);
    assert.equal(sent[0].options.headers.Authorization, `Bearer ${FAKE_TOKEN}`, "normal token path unchanged");
    const rejects = (pattern) => assert.rejects(S.hs("GET", ACCOUNT_PATH), (e) => {
      assert.match(e.message, pattern);
      assert.equal(e.cause, undefined);
      assert.deepEqual(leaked(FAKE_TOKEN, `${e.message}${e.stack}`), []);
      return true;
    });
    // undici's invalid-header and network errors can carry the header value in the message or cause.
    next = () => { throw new TypeError(`Headers.append: "Bearer ${FAKE_TOKEN}" is an invalid header value.`, { cause: { header: `Bearer ${FAKE_TOKEN}` } }); };
    await rejects(/^GET \/account-info\/v3\/details got no answer \(network, proxy or token format\)\.$/);
    // The body read fails with an error that quotes the token.
    next = () => ({ status: 200, ok: true, text: async () => { throw new TypeError(`terminated ${FAKE_TOKEN}`, { cause: new Error(FAKE_TOKEN) }); } });
    await rejects(/got no answer/);
    // An HTTP error body that echoes the token (the token is past the 200-character cut, and inside it).
    next = () => reply(400, `{"message":"bad token Bearer ${FAKE_TOKEN}","token":"${FAKE_TOKEN}"}`);
    await rejects(/^GET \/account-info\/v3\/details -> HTTP 400: .*<token>/);
    next = () => reply(500, `${"x".repeat(190)}${FAKE_TOKEN}`);
    await rejects(/-> HTTP 500: x+<token>$/);
    // A 2xx body that is not JSON and starts with the token: the parser's message is not passed on.
    next = () => reply(200, `${FAKE_TOKEN} not json`);
    await rejects(/^GET \/account-info\/v3\/details -> HTTP 200 answered with a body that is not JSON\.$/);
    assert.ok(sent.every((s) => s.options.headers.Authorization === `Bearer ${FAKE_TOKEN}`), "every call sent the token unchanged");
  });
});

test("[token] HTTP 401 / 403 is reported by status only: a body that echoes part of the token is not printed (R1)", async () => {
  const partial = FAKE_TOKEN.slice(0, 20);
  const sent = [];
  for (const status of [401, 403]) {
    const body = `{"message":"Authentication credentials not found: ${partial}... ${partial.slice(8)}","category":"INVALID_AUTHENTICATION"}`;
    await inDir(settingsDir(FAKE_TOKEN), async (url, options) => {
      sent.push(options.headers.Authorization);
      return { status, ok: false, text: async () => body };
    }, async () => {
      await assert.rejects(S.hs("GET", ACCOUNT_PATH), (e) => {
        assert.equal(e.message, `GET ${ACCOUNT_PATH} -> HTTP ${status} (token refused; the body is not printed).`);
        assert.equal(e.cause, undefined);
        assert.deepEqual(leaked(FAKE_TOKEN, `${e.message}${e.stack}`), [], `${status}: no piece of the token`);
        assert.doesNotMatch(`${e.message}${e.stack}`, /INVALID_AUTHENTICATION|credentials/, `${status}: no part of the body`);
        return true;
      });
    });
  }
  assert.deepEqual(sent, [`Bearer ${FAKE_TOKEN}`, `Bearer ${FAKE_TOKEN}`], "the request is unchanged");
  // The same body through the whole process: the Stopped line holds the status only.
  const stub = `const body = ${JSON.stringify(`{"message":"bad token ${partial}"}`)};
globalThis.fetch = async () => ({ status: 401, ok: false, text: async () => body });`;
  const run = runScript(settingsDir(FAKE_TOKEN), stub);
  assert.equal(run.status, 1);
  assert.match(run.stderr, /^Stopped: GET \/account-info\/v3\/details -> HTTP 401 \(token refused; the body is not printed\)\./);
  assert.deepEqual(leaked(FAKE_TOKEN, run.output), []);
});

test("[token] the Bearer scrub removes a value after 'Bearer ' that is not the whole token (a partial echo)", async () => {
  // Not the whole token, so the whole-token scrub cannot remove it: only the Bearer scrub does.
  const partial = FAKE_TOKEN.slice(0, 24);
  for (const status of [400, 500]) {
    await inDir(settingsDir(FAKE_TOKEN), async () => ({ status, ok: false, text: async () => `{"message":"header Authorization: Bearer ${partial} was malformed"}` }), async () => {
      await assert.rejects(S.hs("GET", ACCOUNT_PATH), (e) => {
        assert.match(e.message, new RegExp(`-> HTTP ${status}: .*Bearer <token> was malformed`));
        assert.deepEqual(leaked(FAKE_TOKEN, `${e.message}${e.stack}`), [], `${status}: no piece of the token`);
        return true;
      });
    });
  }
});
