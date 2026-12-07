import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import type { InternalAxiosRequestConfig } from "axios";
import api from "../services/api";
import {
  getJoinForumByEvent,
  getQuestionsByEvent,
  submitEventRegistration,
} from "../services/joinForm.service";

const originalAdapter = api.defaults.adapter;
const originalMockMode = process.env.NEXT_PUBLIC_JOIN_USE_MOCKS;

beforeEach(() => {
  process.env.NEXT_PUBLIC_JOIN_USE_MOCKS = "false";
});

afterEach(() => {
  api.defaults.adapter = originalAdapter;
  if (originalMockMode === undefined) delete process.env.NEXT_PUBLIC_JOIN_USE_MOCKS;
  else process.env.NEXT_PUBLIC_JOIN_USE_MOCKS = originalMockMode;
});

test("real forms load the event's join forum and its questions", async () => {
  const urls: string[] = [];
  const forum = { id: 5, title: "Join us", event: { id: 42 } };
  api.defaults.adapter = async (config) => {
    urls.push(config.url ?? "");
    return {
      data: config.url === "/join-forums/event/42" ? forum :
        [{ id: 7, content: "Why attend?", type: "EVENT_SPECIFIC", event: { id: 42 } }],
      status: 200, statusText: "OK", headers: {}, config,
    };
  };

  assert.deepEqual(await getJoinForumByEvent(42), forum);
  const questions = await getQuestionsByEvent(42);
  assert.equal(questions[0].id, 7);
  assert.equal(questions[0].required, true);
  assert.deepEqual(urls, ["/join-forums/event/42", "/questions/event/42"]);
});

test("real submission uses authenticated registration and the backend's returned registration ID", async () => {
  const requests: InternalAxiosRequestConfig[] = [];
  const answers = [{ questionId: 7, content: "To learn" }];
  api.defaults.adapter = async (config) => {
    requests.push(config);
    return {
      data: config.url === "/api/registrations" ? { id: 123 } : "Answers submitted successfully.",
      status: 201, statusText: "Created", headers: {}, config,
    };
  };

  assert.equal(await submitEventRegistration(42, answers), "Answers submitted successfully.");
  assert.equal(requests.length, 2);
  assert.equal(requests[0].url, "/api/registrations");
  assert.deepEqual(requests[0].params, { eventId: 42 });
  assert.equal(requests[1].url, "/api/answers/registration/123");
  assert.deepEqual(JSON.parse(requests[1].data), answers);
});

test("registration failures do not submit answers against a fabricated registration ID", async () => {
  let requests = 0;
  api.defaults.adapter = async () => {
    requests += 1;
    throw new Error("Registration failed");
  };

  await assert.rejects(submitEventRegistration(42, []), /Registration failed/);
  assert.equal(requests, 1);
});

test("local demo questions and submissions still work without backend requests", async () => {
  process.env.NEXT_PUBLIC_JOIN_USE_MOCKS = "true";
  api.defaults.adapter = async () => { throw new Error("Demo must not call the API"); };

  const questions = await getQuestionsByEvent(42);
  assert.equal(questions.length, 3);
  assert.equal(questions[2].inputType, "TEXTAREA");
  assert.deepEqual(questions[2].event, { id: 42 });
  assert.equal(await submitEventRegistration(42, []), "Demo submission successful");
});
