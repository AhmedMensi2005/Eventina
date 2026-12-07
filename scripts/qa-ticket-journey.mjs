import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// URLs are fixed to local QA. Alternate databases must still use the QA name prefix.
const database = process.env.EVENTINA_QA_DATABASE || "eventina_qa";
assert.match(database, /^eventina_qa(?:_[a-z0-9_]+)?$/, "Only local QA database names are allowed");
const root = fileURLToPath(new URL("../", import.meta.url));
const fixturePath = new URL("../backend/target/qa-ticket-fixture.json", import.meta.url);
const api = "http://localhost:8180";
const inbox = "http://localhost:8125";
const password = "TicketQA!2026";
const results = [];
const check = (name) => { results.push(name); console.log("PASS " + name); };

function compose(...args) {
  const result = spawnSync("docker", ["compose", "-f", "docker-compose.qa.yml", ...args],
    { cwd: root, encoding: "utf8" });
  if (result.status !== 0) throw new Error("QA Docker command failed: " + args[0]);
  return result.stdout;
}
function sql(query) {
  return compose("exec", "-T", "db", "psql", "-U", "eventina_qa", "-d", database, "-Atc", query).trim();
}
async function request(path, token, body, expected = 200) {
  const response = await fetch(api + path, {
    method: body === undefined ? "GET" : "POST",
    headers: { ...(token ? { Authorization: "Bearer " + token } : {}), "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  assert.equal(response.status, expected, "Unexpected HTTP result for " + path.replace(/\/api\/tickets\/.*/, "/api/tickets/[redacted]"));
  if (!response.ok) return null;
  const text = await response.text();
  try { return JSON.parse(text); } catch { return text; }
}
async function waitFor(read, accept, label, timeout = 35_000) {
  const deadline = Date.now() + timeout;
  do {
    const value = await read();
    if (accept(value)) return value;
    await new Promise(resolve => setTimeout(resolve, 750));
  } while (Date.now() < deadline);
  throw new Error("Timed out: " + label);
}
async function messages() {
  return (await (await fetch(inbox + "/api/v1/messages")).json()).messages || [];
}
async function inboxFor(email) {
  return (await messages()).filter(message => message.To.some(recipient => recipient.Address === email));
}
function save(fixture) { writeFileSync(fixturePath, JSON.stringify(fixture, null, 2)); }

async function setup() {
  await waitFor(async () => {
    try { return (await fetch(api + "/api/events/available")).status; }
    catch { return 0; }
  }, status => status === 200, "QA backend readiness");
  const run = Date.now();
  const fixture = { run, password, accounts: {} };
  for (const role of ["participant", "organizer", "other", "rejected", "failure"]) {
    const email = role + "-" + run + "@eventina.test";
    const user = await request("/api/auth/register", null, {
      firstName: role === "participant" ? "Amira" : "QA", lastName: "Participant", email, password,
    }, 201);
    fixture.accounts[role] = { id: user.id, email };
  }
  // Joined user inheritance requires a real organizer row and its company.
  const companyId = Number(sql("INSERT INTO companies (name) VALUES ('Ticket QA " + run + "') RETURNING id").split("\n")[0]);
  assert.ok(companyId > 0);
  sql("UPDATE users SET role='ORGANIZER' WHERE id=" + fixture.accounts.organizer.id);
  sql("INSERT INTO organizers (id, company_id) VALUES (" + fixture.accounts.organizer.id + "," + companyId + ")");
  for (const account of Object.values(fixture.accounts)) {
    const login = await request("/api/auth/login", null, { email: account.email, password });
    account.jwt = login.accessToken;
  }
  const organizer = fixture.accounts.organizer.jwt;
  fixture.event = await request("/events", organizer, {
    title: "Ticket QA Gathering " + run, description: "Synthetic local integration test",
    categorie: "Technology", location: "Tunis QA Hall", startsAt: "2027-01-15T09:30:00",
    endsAt: "2027-01-15T12:00:00", capacity: 50, status: "PUBLISHED", privacy: "PUBLIC",
  }, 201);
  assert.equal(fixture.event.companyId, companyId);
  for (const path of ["/api/events", "/api/events/search", "/api/events/available"]) {
    const listed = await request(path, organizer);
    assert.ok(listed.some(event => event.id === fixture.event.id));
    assert.equal(listed.find(event => event.id === fixture.event.id).company, undefined);
  }
  check("Event creation infers the staff company; event lists return valid finite JSON");
  fixture.questions = [];
  for (const content of ["Your full name", "Why would you like to attend?"]) {
    fixture.questions.push(await request("/questions", organizer,
      { content, type: "EVENT_SPECIFIC", event: { id: fixture.event.id } }, 201));
  }
  const questions = await request("/questions/event/" + fixture.event.id, organizer);
  assert.ok(fixture.questions.every(question => questions.some(item => item.id === question.id)));
  check("Join questions load without serializing company or staff relationships");
  mkdirSync(new URL("../backend/target/", import.meta.url), { recursive: true });
  save(fixture);
  console.log(JSON.stringify({ eventId: fixture.event.id, participantEmail: fixture.accounts.participant.email,
    joinUrl: "http://localhost:3100/admin/events/" + fixture.event.id + "/join-form" }));
}

async function join() {
  const fixture = JSON.parse(readFileSync(fixturePath, "utf8"));
  const token = fixture.accounts.participant.jwt;
  // Exercise the same-origin proxy and the same two requests as submitEventRegistration.
  async function frontendRequest(path, body, expected) {
    const response = await fetch("http://localhost:3100/api/backend" + path, {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, expected, "Unexpected frontend proxy result for " + path);
    return response;
  }
  const response = await frontendRequest("/api/registrations?eventId=" + fixture.event.id, null, 201);
  const registration = await response.json();
  assert.equal(registration.status, "PENDING");
  await frontendRequest("/api/answers/registration/" + registration.id,
    fixture.questions.map(question => ({ questionId: question.id, content: "Synthetic QA answer" })), 201);
  check("Frontend proxy creates a pending registration and submits answers using its returned ID");
}

async function verify() {
  const fixture = JSON.parse(readFileSync(fixturePath, "utf8"));
  const { participant, organizer, other, rejected, failure } = fixture.accounts;
  const registrationId = Number(sql("SELECT id FROM event_registrations WHERE event_id=" + fixture.event.id + " AND user_id=" + participant.id));
  assert.ok(registrationId > 0, "Submit the Join Form in the browser before verification");
  assert.equal(sql("SELECT status FROM event_registrations WHERE id=" + registrationId), "PENDING");
  assert.equal(Number(sql("SELECT count(*) FROM answers WHERE registration_id=" + registrationId)), fixture.questions.length);
  assert.equal(Number(sql("SELECT count(*) FROM tickets WHERE registration_id=" + registrationId)), 0);
  check("Join Form creates a PENDING PostgreSQL registration with its answers and no ticket");

  const approval = "/api/registrations/" + registrationId + "/approve";
  await request(approval, participant.jwt, {}, 403);
  await request(approval, null, {}, 401);
  check("Participant and anonymous approval are denied");
  const ticket = await request(approval, organizer.jwt, {});
  fixture.ticket = ticket; fixture.registrationId = registrationId; save(fixture);
  assert.equal(ticket.registrationStatus, "CONFIRMED");
  assert.match(ticket.accessToken, /^[A-Za-z0-9_-]{43}$/);
  assert.match(ticket.qrToken, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(ticket.accessToken, ticket.qrToken);
  const repeats = await Promise.all([request(approval, organizer.jwt, {}), request(approval, organizer.jwt, {})]);
  for (const repeated of repeats) assert.deepEqual(repeated, ticket);
  assert.equal(Number(sql("SELECT count(*) FROM tickets WHERE registration_id=" + registrationId)), 1);
  assert.equal(Number(sql("SELECT count(*) FROM acceptance_email_deliveries WHERE ticket_id=" + ticket.id)), 1);
  check("Approval and concurrent repeats persist one unique ticket and one outbox row");

  const delivered = await waitFor(() => inboxFor(participant.email), list => list.length === 1, "acceptance delivery");
  const email = await (await fetch(inbox + "/api/v1/message/" + delivered[0].ID)).json();
  const ticketUrl = "http://localhost:3100/ticket/" + ticket.accessToken;
  assert.ok(email.HTML.includes(ticketUrl)); assert.ok(email.Text.includes(ticketUrl));
  assert.ok(email.Text.includes(ticket.event.title)); assert.ok(email.Text.includes(ticket.event.location));
  fixture.mailId = delivered[0].ID; save(fixture);
  check("Mailpit receives HTML and plain-text acceptance with the correct frontend URL and details");

  const response = await fetch(api + ticket.ticketPath, { headers: { Authorization: "Bearer " + participant.jwt } });
  assert.equal(response.status, 200); assert.match(response.headers.get("cache-control"), /no-store/);
  assert.equal((await response.json()).qrToken, ticket.qrToken);
  await request(ticket.ticketPath, other.jwt, undefined, 404);
  await request(ticket.ticketPath, null, undefined, 401);
  await request("/api/tickets/invalid-link", participant.jwt, undefined, 404);
  await request("/api/tickets/" + ticket.qrToken, participant.jwt, undefined, 404);
  check("Owner retrieval is uncached; other users, anonymous callers, invalid links and QR credentials are denied");

  sql("UPDATE event_registrations SET status='CANCELLED' WHERE id=" + registrationId);
  try { await request(ticket.ticketPath, participant.jwt, undefined, 404); }
  finally { sql("UPDATE event_registrations SET status='CONFIRMED' WHERE id=" + registrationId); }
  check("Revoking a registration immediately invalidates its existing access token");

  const denied = await request("/api/registrations?eventId=" + fixture.event.id + "&userId=" + rejected.id, rejected.jwt, null, 201);
  sql("UPDATE event_registrations SET status='CANCELLED' WHERE id=" + denied.id);
  await request("/api/registrations/" + denied.id + "/approve", organizer.jwt, {}, 409);
  assert.equal(Number(sql("SELECT count(*) FROM tickets WHERE registration_id=" + denied.id)), 0);
  assert.equal((await inboxFor(rejected.email)).length, 0);
  check("Rejected registration cannot be approved and receives no ticket or email");

  const failed = await request("/api/registrations?eventId=" + fixture.event.id + "&userId=" + failure.id, failure.jwt, null, 201);
  compose("stop", "mailpit");
  let failureTicket;
  try {
    failureTicket = await request("/api/registrations/" + failed.id + "/approve", organizer.jwt, {});
    await waitFor(async () => sql("SELECT status FROM acceptance_email_deliveries WHERE ticket_id=" + failureTicket.id),
      value => value === "FAILED", "SMTP failure persistence");
    assert.equal(sql("SELECT status FROM event_registrations WHERE id=" + failed.id), "CONFIRMED");
    assert.equal(Number(sql("SELECT count(*) FROM tickets WHERE registration_id=" + failed.id)), 1);
    check("SMTP outage records failure without rolling back approval or ticket");
  } finally { compose("start", "mailpit"); }
  await waitFor(async () => sql("SELECT status FROM acceptance_email_deliveries WHERE ticket_id=" + failureTicket.id),
    value => value === "SENT", "automatic SMTP retry");
  assert.ok(Number(sql("SELECT attempts FROM acceptance_email_deliveries WHERE ticket_id=" + failureTicket.id)) >= 2);
  assert.equal((await inboxFor(failure.email)).length, 1);
  assert.equal((await inboxFor(participant.email)).length, 1, "Mailpit must retain the original acceptance during the SMTP outage");
  check("Automatic retry delivers one email after SMTP recovery");
  const logs = compose("logs", "--no-color", "backend", "frontend");
  for (const secret of [ticket.accessToken, ticket.qrToken, participant.jwt, failureTicket.accessToken])
    assert.equal(logs.includes(secret), false, "Sensitive credential appeared in application logs");
  check("Application logs contain no tested ticket or authentication credentials");
  save(fixture);
  writeFileSync(new URL("../backend/target/qa-ticket-results.json", import.meta.url), JSON.stringify({ results }, null, 2));
  console.log("API/database/SMTP assertions passed: " + results.length);
}

async function race() {
  const fixture = JSON.parse(readFileSync(fixturePath, "utf8"));
  const email = "race-" + Date.now() + "@eventina.test";
  const user = await request("/api/auth/register", null,
    { firstName: "Concurrent", lastName: "QA", email, password }, 201);
  const login = await request("/api/auth/login", null, { email, password });
  const registration = await request("/api/registrations?eventId=" + fixture.event.id + "&userId=" + user.id,
    login.accessToken, null, 201);
  const approval = "/api/registrations/" + registration.id + "/approve";
  const [first, second] = await Promise.all([
    request(approval, fixture.accounts.organizer.jwt, {}), request(approval, fixture.accounts.organizer.jwt, {}),
  ]);
  assert.deepEqual(first, second);
  assert.equal(Number(sql("SELECT count(*) FROM tickets WHERE registration_id=" + registration.id)), 1);
  assert.equal(Number(sql("SELECT count(*) FROM acceptance_email_deliveries WHERE ticket_id=" + first.id)), 1);
  await waitFor(() => inboxFor(email), list => list.length === 1, "concurrent first approval email");
  check("Concurrent first approvals on PostgreSQL create one ticket, one outbox row and one acceptance email");
  const resultsPath = new URL("../backend/target/qa-ticket-results.json", import.meta.url);
  const previous = JSON.parse(readFileSync(resultsPath, "utf8"));
  writeFileSync(resultsPath, JSON.stringify({ results: [...previous.results, ...results] }, null, 2));
}

try {
  if (process.argv[2] === "setup") await setup();
  else if (process.argv[2] === "join") await join();
  else if (process.argv[2] === "verify") await verify();
  else if (process.argv[2] === "race") await race();
  else throw new Error("Use setup, join, verify or race; verify requires a submitted Join Form (browser or join)");
} catch (error) {
  // Avoid dumping requests, JWTs or ticket URLs when a QA assertion fails.
  console.error("QA failed: " + error.message.replace(/[A-Za-z0-9_-]{43,}/g, "[redacted]"));
  process.exitCode = 1;
}
