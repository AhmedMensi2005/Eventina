import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import api from "../services/api";

const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");

beforeEach(() => {
  Object.defineProperty(globalThis, "window", { configurable: true, value: {} });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: () => "expired-session", removeItem: () => undefined },
  });
});

afterEach(() => {
  for (const [name, descriptor] of [
    ["window", originalWindow],
    ["localStorage", originalStorage],
  ] as const) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else Reflect.deleteProperty(globalThis, name);
  }
});

async function authorizationFor(url: string, suppliedHeader?: string) {
  const response = await api.request<{ authorization: unknown }>({
    method: "POST",
    url,
    headers: suppliedHeader ? { Authorization: suppliedHeader } : {},
    adapter: async (config) => ({
      data: { authorization: config.headers.get("Authorization") },
      status: 200,
      statusText: "OK",
      headers: {},
      config,
    }),
  });
  return response.data.authorization;
}

test("expired stored sessions cannot override credential-based login", async () => {
  assert.equal(await authorizationFor("/api/auth/login"), undefined);
});

test("public registration strips stale authorization, including supplied headers", async () => {
  assert.equal(await authorizationFor("/api/auth/register", "Bearer another-expired-session"), undefined);
});

test("protected application requests retain the existing session authentication", async () => {
  assert.equal(await authorizationFor("/api/registrations"), "Bearer expired-session");
});
