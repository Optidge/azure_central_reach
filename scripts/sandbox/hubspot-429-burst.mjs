// LV-07 (run sheet E4.6): about 200 sandbox GETs in 10 seconds with the function app's HubSpot token,
// so the next integration run meets a HubSpot 429 and must wait at least Retry-After.
// SANDBOX ONLY: the portal check (52311591, SANDBOX) runs first; production 50317927 is refused.
// GET only (the account-info read and one record read repeated); nothing is written anywhere.
// Prints only the number of 429 answers and the largest Retry-After; never a token or a value.
// The token is HUBSPOT_PRIVATE_APP_TOKEN from local.settings.json (assumed to be the function app's
// private app; the run sheet asks Zeke to confirm). Dry run unless --run (loads nothing, calls nothing).
// Usage (repo root): NODE_USE_ENV_PROXY=1 node scripts/sandbox/hubspot-429-burst.mjs --run [--count 200]
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { SANDBOX_PORTAL, PRODUCTION_PORTAL } from "./e2e-plan.mjs";

const args = process.argv.slice(2);
const count = Number(args.includes("--count") ? args[args.indexOf("--count") + 1] : 200);
const WINDOW_MS = 10000;
// The script's own stops: fixed text, printed. Any other error is not printed (see the catch at the end).
class Stop extends Error {}
// A bearer token is RFC 6750 b64token characters only (the create-test-records.mjs check). Anything else
// (CR, LF, NUL, a space, a trailing newline) is refused before fetch, whose invalid-header error quotes
// the whole "Bearer <token>" value. The messages name the variable only, never the value.
const TOKEN_FORMAT = /^[A-Za-z0-9\-._~+/]+=*$/;
function loadToken() {
  let settings;
  try {
    settings = JSON.parse(readFileSync(resolve("local.settings.json"), "utf8"));
  } catch {
    // The parser's own message can quote the file, so it is not passed on.
    throw new Stop("local.settings.json could not be read as JSON (run from the repo root).");
  }
  const token = settings?.Values?.HUBSPOT_PRIVATE_APP_TOKEN;
  if (!token) throw new Stop("HUBSPOT_PRIVATE_APP_TOKEN is not in local.settings.json");
  if (typeof token !== "string" || !TOKEN_FORMAT.test(token)) {
    throw new Stop("HUBSPOT_PRIVATE_APP_TOKEN in local.settings.json has a character outside a bearer token " +
      "(a line break, NUL, space or other): fix the value; it is not printed.");
  }
  return token;
}

async function main() {
  if (!Number.isInteger(count) || count < 1 || count > 400) throw new Stop("--count is 1 to 400.");
  if (!args.includes("--run")) {
    console.log(`DRY RUN (LV-07): would check the sandbox portal, then send ${count} GET /account-info/v3/details over ${WINDOW_MS / 1000} s. Nothing was sent. Add --run.`);
    return;
  }
  const token = loadToken();
  const get = () => fetch("https://api.hubapi.com/account-info/v3/details", { headers: { Authorization: `Bearer ${token}` } });
  let first;
  let acct = null;
  try {
    first = await get();
    if (first.ok) acct = await first.json();
  } catch {
    // Rebuilt with no cause: a fetch error can quote the request headers, and a JSON parse error the body.
    throw new Stop("The sandbox portal check got no readable answer (network, proxy, token format or body). Stopped.");
  }
  // The status only, never the body (a 401 / 403 body could echo part of the token).
  if (!first.ok) throw new Stop(`The sandbox portal check got HTTP ${first.status}. Stopped.`);
  if (String(acct?.portalId) === PRODUCTION_PORTAL) throw new Stop("This token is HubSpot PRODUCTION. Stopped.");
  if (String(acct?.portalId) !== SANDBOX_PORTAL || acct?.accountType !== "SANDBOX") throw new Stop(`Not sandbox ${SANDBOX_PORTAL}. Stopped.`);
  const started = Date.now();
  const answers = await Promise.all(Array.from({ length: count }, (_, i) =>
    new Promise((r) => setTimeout(r, Math.floor((i * WINDOW_MS) / count))).then(get).then((res) => ({ status: res.status, retryAfter: res.headers.get("retry-after") }), () => ({ status: null }))));
  const limited = answers.filter((a) => a.status === 429);
  const maxRetryAfter = Math.max(0, ...limited.map((a) => Number(a.retryAfter) || 0));
  const failed = answers.filter((a) => a.status === null).length;
  console.log(`LV-07 burst: ${count} GETs in ${((Date.now() - started) / 1000).toFixed(1)} s; 429 answers ${limited.length}; ` +
    `largest Retry-After ${maxRetryAfter || "none"} s${failed ? `; ${failed} with no answer` : ""}. Now make the CO-W Case edit: --e2e-push E4-LV07 --part 2 --write.`);
  console.log(`SUMMARY hubspot-429-burst LV-07: PASS ${limited.length ? 1 : 0}, FAIL ${limited.length ? 0 : 1}, SKIP 0; records []; HubSpot calls ${count + 1}; CentralReach calls 0; exit ${limited.length ? 0 : 1}`);
  if (!limited.length) process.exitCode = 1;
}

// The script's own stops (fixed text: no token, no body, no cause) print their message; any other error
// is one fixed line, never its message, stack or cause.
main().catch((e) => {
  console.error(e instanceof Stop ? `Stopped: ${e.message}` : "Stopped: an unexpected error (not printed: it could quote the token or an answer).");
  process.exitCode = 1;
});
