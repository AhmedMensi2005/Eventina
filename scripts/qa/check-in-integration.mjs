// Only runs against the dedicated check-in Compose stack. Never use production data.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHmac } from 'node:crypto';

const base = 'http://127.0.0.1:8380';
const password = 'Password123!'; // Existing development initializer credential, isolated stack only.
async function call(path, token, method = 'GET', body) {
  const response = await fetch(base + path, { method, headers: {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(body ? { 'Content-Type': 'application/json' } : {}),
  }, body: body ? JSON.stringify(body) : undefined });
  const text = await response.text();
  let data;
  try { data = JSON.parse(text); } catch { data = null; }
  return { status: response.status, data, headers: response.headers };
}
async function login(email) {
  const result = await call('/api/auth/login', null, 'POST', { email, password });
  assert.equal(result.status, 200, 'login');
  return result.data.accessToken;
}
function pass(label) { console.log(`PASS ${label}`); }
if (process.argv.includes('--verify-restart')) {
  const state = JSON.parse(await readFile(join(tmpdir(), 'eventina-checkin-integration-state.json'), 'utf8'));
  const token = await login('yassine@test.com');
  const endpoint = `/api/events/${state.eventId}/check-ins`;
  const input = { ticketCode: state.people[0].ticket.qrToken, method: 'QR_SCAN' };
  const result = await call(endpoint + '/verify', token, 'POST', input);
  assert.equal(result.status, 200);
  assert.deepEqual(result.data.checkIn, state.original);
  const duplicate = await call(endpoint, token, 'POST', input);
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.data.code, 'ALREADY_CHECKED_IN');
  const stats = (await call(endpoint + '/stats', token)).data;
  assert.ok(stats.totalCheckedInParticipants >= 2);
  pass(`container restart preserved original attendance identity/time/operator/method; duplicates rejected; count ${stats.totalCheckedInParticipants}`);
  process.exit(0);
}
const admin = await login('admin@test.com');
const organizer = await login('yassine@test.com');
const unrelated = await login('lea@test.com');
const staff = await call('/api/users?role=ORGANIZER', admin);
assert.equal(staff.status, 200);
const assigned = staff.data.find(u => u.email === 'yassine@test.com');
assert.ok(assigned);
const run = Date.now();
const eventPayload = {
  title: `Check-in integration QA ${run}`, description: 'Synthetic integration registrations only',
  categorie: 'QA', location: 'Isolated test venue', startsAt: '2027-01-10T10:00:00',
  endsAt: '2027-01-10T14:00:00', capacity: 25, status: 'PUBLISHED', privacy: 'PUBLIC',
  organizers: [{ id: assigned.id }],
};
const created = await call('/api/events', admin, 'POST', eventPayload);
assert.equal(created.status, 201, 'create event');
const eventId = created.data.id;
const other = await call('/api/events', admin, 'POST', { ...eventPayload, title: `Other QA ${run}` });
assert.equal(other.status, 201);
pass(`create dedicated events ${eventId}, ${other.data.id} through API`);
const people = [];
for (let i = 0; i < 7; i++) {
  const email = `checkin-${run}-${i}@eventina.test`;
  const account = await call('/api/auth/register', null, 'POST', {
    firstName: `QA${i}`, lastName: 'Checkin', email, password,
  });
  assert.equal(account.status, 201, 'register participant account');
  const token = await login(email);
  const registration = await call(`/api/registrations?eventId=${eventId}`, token, 'POST');
  assert.equal(registration.status, 201, 'register event');
  const person = { email, token, registrationId: registration.data.id };
  if (i < 6) {
    const ticket = await call(`/api/registrations/${person.registrationId}/approve`, organizer, 'POST');
    assert.equal(ticket.status, 200, 'approve through existing workflow');
    assert.match(ticket.data.qrToken, /^[A-Za-z0-9_-]{43}$/);
    assert.ok(ticket.data.qrToken !== ticket.data.accessToken, 'admission and page credentials must differ');
    person.ticket = ticket.data;
    const ownTicket = await call(`/api/tickets/${person.ticket.accessToken}`, token);
    assert.equal(ownTicket.status, 200);
    assert.ok(ownTicket.data.qrToken === person.ticket.qrToken, 'owner retrieval must preserve the admission credential');
  }
  people.push(person);
}
pass('seven accounts/registrations; six approved tickets obtained as participants; one remains PENDING');
const endpoint = `/api/events/${eventId}/check-ins`;
const input = (i, method = 'MANUAL_CODE') => ({ ticketCode: people[i].ticket.qrToken, method });
let result = await call(endpoint + '/verify', organizer, 'POST', input(0));
assert.equal(result.status, 200);
assert.equal(result.data.ticketStatus, 'VALID');
assert.equal(result.data.checkIn, null);
assert.equal(result.headers.get('cache-control'), 'no-store');
assert.equal((await call(endpoint + '/stats', organizer)).data.totalCheckedInParticipants, 0);
pass('verification and cancelled-before-confirmation snapshot leave attendance unchanged');
result = await call(endpoint, organizer, 'POST', input(0));
assert.equal(result.status, 201);
const original = result.data.checkIn;
assert.equal((await call(endpoint + '/stats', organizer)).data.totalCheckedInParticipants, 1);
assert.equal((await call(endpoint + '?search=QA0', organizer)).data.totalElements, 1);
result = await call(endpoint + '/verify', organizer, 'POST', input(0, 'QR_SCAN'));
assert.equal(result.data.ticketStatus, 'CHECKED_IN');
assert.deepEqual(result.data.checkIn, original);
result = await call(endpoint, organizer, 'POST', input(0));
assert.equal(result.status, 409);
assert.equal(result.data.code, 'ALREADY_CHECKED_IN');
pass('confirm, statistics/search refresh, used-ticket verification and duplicate rejection');
const race = await Promise.all([
  call(endpoint, organizer, 'POST', input(1, 'QR_SCAN')),
  call(endpoint, organizer, 'POST', input(1)),
]);
assert.deepEqual(race.map(r => r.status).sort(), [201, 409]);
assert.equal(race.find(r => r.status === 409).data.code, 'ALREADY_CHECKED_IN');
assert.equal((await call(endpoint + '/stats', organizer)).data.totalCheckedInParticipants, 2);
pass('two simultaneous QR/manual HTTP confirmations produce one attendance');
for (const [label, path, token, body, status, code] of [
  ['wrong event', `/api/events/${other.data.id}/check-ins/verify`, organizer, input(2), 409, 'WRONG_EVENT'],
  ['unknown token', endpoint + '/verify', organizer, { ticketCode: 'x'.repeat(43), method: 'QR_SCAN' }, 404, 'INVALID_TICKET'],
  ['malformed QR', endpoint + '/verify', organizer, { ticketCode: '{"ticket":1}', method: 'QR_SCAN' }, 400, 'INVALID_REQUEST'],
  ['page access token rejected', endpoint + '/verify', organizer, { ticketCode: people[2].ticket.accessToken, method: 'QR_SCAN' }, 404, 'INVALID_TICKET'],
  ['unrelated organizer', endpoint + '/verify', unrelated, input(2), 403, 'FORBIDDEN'],
  ['participant forbidden', endpoint + '/verify', people[2].token, input(2), 403, 'FORBIDDEN'],
  ['missing authentication', endpoint + '/verify', null, input(2), 401, null],
]) {
  const response = await call(path, token, 'POST', body);
  assert.equal(response.status, status, label);
  if (code) assert.equal(response.data.code, code, label);
  assert.ok(!JSON.stringify(response.data).includes(people[2].ticket.qrToken));
  pass(label);
}
// Sign an expired token using only the public dedicated QA signing key; never a real JWT secret.
const header = Buffer.from(JSON.stringify({ alg: 'HS256' })).toString('base64url');
const payload = Buffer.from(JSON.stringify({ sub: 'yassine@test.com', roles: ['ROLE_ORGANIZER'],
  iat: 1, exp: 2 })).toString('base64url');
const signature = createHmac('sha256', Buffer.alloc(32)).update(`${header}.${payload}`).digest('base64url');
assert.equal((await call(endpoint + '/stats', `${header}.${payload}.${signature}`)).status, 401);
pass('expired signed authentication rejected');
// Use event cancellation via normal management API between verify and confirmation.
const verified = await call(`/api/events/${eventId}/check-ins/verify`, organizer, 'POST', input(5));
assert.equal(verified.status, 200);
const update = await call(`/api/events/${eventId}`, admin, 'PUT', { ...eventPayload, status: 'CANCELLED' });
assert.equal(update.status, 200);
result = await call(endpoint, organizer, 'POST', input(5));
assert.equal(result.status, 409);
assert.equal(result.data.code, 'TICKET_REVOKED');
const cancelledStats = (await call(endpoint + '/stats', organizer)).data;
assert.equal(cancelledStats.totalCheckedInParticipants, 2);
assert.equal(cancelledStats.totalEligibleParticipants, 0);
assert.equal(cancelledStats.remainingEligibleParticipants, 0);
assert.equal(cancelledStats.attendancePercentage, 0);
assert.equal((await call(`/api/events/${eventId}`, admin, 'PUT', eventPayload)).status, 200);
pass('cancellation between verification and confirmation rejected; historical stats preserved; dedicated event republished');
const declined = await call(`/api/registrations/${people[6].registrationId}/decline`, organizer, 'POST');
assert.equal(declined.status, 200);
assert.equal((await call(`/api/registrations/${people[6].registrationId}/approve`, organizer, 'POST')).status, 409);
pass('declined pending registration cannot receive ticket (approval not bypassed)');
const registrations = await call(`/api/registrations/event/${eventId}`, organizer);
assert.equal(registrations.data.length, 7);
const finalStats = (await call(endpoint + '/stats', organizer)).data;
assert.equal(finalStats.totalCheckedInParticipants, 2);
const output = join(tmpdir(), 'eventina-checkin-integration-state.json');
// Private local scratch state supports browser/restart assertions, never printed or committed.
await writeFile(output, JSON.stringify({ eventId, otherEventId: other.data.id, people, original, run }), { mode: 0o600 });
console.log(JSON.stringify({ eventId, registrationIds: people.map(p => p.registrationId),
  historicalAttendance: finalStats.totalCheckedInParticipants, eligible: finalStats.totalEligibleParticipants }));
