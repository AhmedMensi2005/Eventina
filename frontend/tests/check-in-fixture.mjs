// Explicit browser-test fixture only. Never imported by application code.
// Run: node tests/check-in-fixture.mjs
// Start Next separately with NEXT_PUBLIC_API_URL=http://localhost:3201
import { createServer } from "node:http";
import QRCode from "qrcode";

let consumed = false;
const attendance = { id: 41, checkedInAt: "2026-12-05T19:25:30Z", method: "MANUAL_CODE", performedBy: { id: 12, fullName: "Alex Organizer" } };
const ticket = { eventId: 8, ticketId: 10, registrationId: 20, registrationStatus: "CONFIRMED", registeredAt: "2026-12-01T10:30:00", ticketStatus: "VALID", participant: { id: 30, firstName: "Sam", lastName: "Example", fullName: "Sam Example", email: "sam@example.test" }, checkIn: null };
const used = () => ({ ...ticket, ticketStatus: "CHECKED_IN", checkIn: attendance });

createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") { res.writeHead(204); res.end(); return; }
  const url = new URL(req.url, "http://localhost:3201");
  const send = (data, status = 200) => { res.writeHead(status); res.end(JSON.stringify(data)); };
  if (url.pathname === "/__qr") { send({ url: await QRCode.toDataURL("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq", { width: 512, margin: 6 }) }); return; }
  if (url.pathname === "/__reset") { consumed = false; send({ reset: true }); return; }
  if (url.pathname === "/api/auth/me") { send({ id: 12, firstName: "Alex", lastName: "Organizer", role: "ORGANIZER" }); return; }
  if (url.pathname === "/api/events/8") { send({ id: 8, title: "Community Gathering — Browser Test" }); return; }
  if (url.pathname.endsWith("/stats")) {
    send({ eventId: 8, totalEligibleParticipants: 2, totalCheckedInParticipants: consumed ? 1 : 0, eligibleCheckedInParticipants: consumed ? 1 : 0, remainingEligibleParticipants: consumed ? 1 : 2, attendancePercentage: consumed ? 50 : 0 }); return;
  }
  if (req.method === "POST") {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    let body;
    try { body = JSON.parse(raw); } catch { send({ code: "INVALID_REQUEST" }, 400); return; }
    const errors = { invalid: "INVALID_TICKET", wrong: "WRONG_EVENT", pending: "REGISTRATION_NOT_APPROVED", revoked: "TICKET_REVOKED", forbidden: "FORBIDDEN" };
    if (errors[body.ticketCode]) { send({ code: errors[body.ticketCode] }, body.ticketCode === "forbidden" ? 403 : 409); return; }
    if (body.ticketCode === "network") { send({}, 503); return; }
    if (url.pathname.endsWith("/verify")) { send(consumed ? used() : ticket); return; }
    if (consumed || body.ticketCode === "race") { consumed = true; send({ code: "ALREADY_CHECKED_IN", checkIn: attendance }, 409); return; }
    attendance.method = body.method;
    consumed = true; send(used(), 201); return;
  }
  if (url.pathname === "/api/events/8/check-ins") {
    const query = (url.searchParams.get("search") || "").toLowerCase();
    const match = consumed && "sam example sam@example.test".includes(query);
    send({ content: match ? [used()] : [], page: 0, size: 20, totalElements: match ? 1 : 0, totalPages: match ? 1 : 0 }); return;
  }
  send({ code: "EVENT_NOT_FOUND" }, 404);
}).listen(3201, "127.0.0.1", () => console.log("Test-only check-in fixture: http://localhost:3201"));
