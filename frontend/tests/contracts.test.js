import { describe, it, expect, vi, afterEach } from "vitest";
import { getContext as start } from "@/features/business/services/businessService";
import { getContext as loans } from "@/features/loans/services/loanService";
import { getContext as schemes } from "@/features/schemes/services/schemeService";
import { conversationConfig } from "@/features/business/services/conversationConfig";
import { encodePcm } from "@/features/assistant/services/voiceService";
import {
  socketAddress,
  createChat,
} from "@/features/assistant/services/chatService";
import {
  getWeather,
  kolkata,
} from "@/features/weather/services/weatherService";
import { apiUrl } from "@/lib/api";

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: async () => ({
        data: { session: { access_token: "test-token" } },
      }),
    },
  },
}));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("retries startup once and never resends a completed handshake or turn", async () => {
  vi.useFakeTimers();
  const sockets = [];
  vi.stubGlobal(
    "WebSocket",
    class {
      static OPEN = 1;
      readyState = 1;
      constructor() {
        sockets.push(this);
      }
      send = vi.fn();
      close = vi.fn();
    },
  );
  const closed = vi.fn();
  const chat = createChat(undefined, vi.fn(), closed);
  const pending = chat.connect();
  sockets[0].onclose({ code: 1006 });
  await vi.advanceTimersByTimeAsync(600);
  const ws = sockets[1];
  await ws.onopen();
  ws.onmessage({ data: '{"type":"connected"}' });
  expect(await pending).toBe(ws);
  ws.send('{"text":"hello"}');
  ws.onclose({ code: 1011 });
  await vi.advanceTimersByTimeAsync(30000);
  expect(sockets).toHaveLength(2);
  expect(ws.send).toHaveBeenCalledTimes(2);
  expect(closed).toHaveBeenCalledTimes(1);
});
const fields = (values) =>
  Object.fromEntries(
    Object.entries(values).map(([id, value]) => [id, { value }]),
  );
describe("advisory form contracts", () => {
  it("trims the business idea and location", () => {
    const context = start(
      fields({
        idea: " Tea stall ",
        location: " Kolkata ",
        type: "Food business",
        investment: "Below ₹50,000",
        existing: "No",
      }),
    );
    expect(context).toEqual({
      intent: "start_business",
      businessIdea: "Tea stall",
      location: "Kolkata",
      businessType: "Food business",
      investment: "Below ₹50,000",
      existingBusiness: "No",
    });
    expect(conversationConfig(context).description).toContain(
      "Tea stall • Kolkata",
    );
  });
  it("keeps loan fields out of the WebSocket URL", () => {
    const context = loans(
      fields({
        "loan-purpose": "A & B",
        "loan-amount": "₹1 lakh",
        "business-status": "Running",
        "business-type": "Shop",
        location: "কলকাতা",
        "existing-loan": "No",
        "monthly-income": "Regular",
        "credit-history": "No",
      }),
    );
    expect(context).toEqual({
      intent: "loan_support",
      loanPurpose: "A & B",
      loanAmount: "₹1 lakh",
      businessStatus: "Running",
      businessType: "Shop",
      location: "কলকাতা",
      existingLoan: "No",
      monthlyIncome: "Regular",
      creditHistory: "No",
    });
    expect(new URL(socketAddress(context)).search).toBe("");
  });
  it("preserves the scheme eligibility fields", () => {
    const context = schemes(
      fields({
        occupation: "farmer",
        business: "yes",
        "age-group": "26-40",
        "annual-income": "1-3-lakh",
        gender: "male",
        location: "West Bengal",
      }),
    );
    expect(context).toEqual({
      intent: "government_schemes",
      occupation: "farmer",
      business: "yes",
      ageGroup: "26-40",
      annualIncome: "1-3-lakh",
      gender: "male",
      location: "West Bengal",
    });
    expect(conversationConfig(context).questions).toHaveLength(4);
  });
});
it("uses a plain voice endpoint for the dashboard", () =>
  expect(socketAddress()).toBe(apiUrl.replace(/^http/, "ws") + "/ws/voice"));
it("clips samples before encoding signed PCM16", () => {
  expect([...new Int16Array(encodePcm([-2, -1, -0.5, 0, 0.5, 1, 2]))]).toEqual([
    -32768, -32768, -16384, 0, 16383, 32767, 32767,
  ]);
});
it("shares one socket during startup and ignores messages after disposal", async () => {
  let socket;
  const onMessage = vi.fn();
  vi.stubGlobal(
    "WebSocket",
    class {
      static CONNECTING = 0;
      static OPEN = 1;
      readyState = 0;
      constructor() {
        socket = this;
      }
      send = vi.fn();
      close() {
        this.onclose();
      }
    },
  );
  const chat = createChat(null, onMessage, vi.fn());
  const first = chat.connect();
  expect(chat.connect()).toBe(first);
  socket.readyState = 1;
  await socket.onopen();
  expect(JSON.parse(socket.send.mock.calls[0][0])).toEqual({
    type: "auth",
    access_token: "test-token",
    context: null,
  });
  expect(chat.connect()).toBe(first);
  socket.onmessage({ data: '{"type":"connected"}' });
  expect(await first).toBe(socket);
  chat.close();
  socket.onmessage({ data: '{"type":"transcript","text":"late"}' });
  expect(onMessage).not.toHaveBeenCalled();
});
it("uses the original Kolkata fallback coordinates", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValue({ ok: true, json: async () => ({ temperature: 32 }) });
  vi.stubGlobal("fetch", fetch);
  expect(await getWeather(kolkata)).toEqual({ temperature: 32 });
  expect(fetch).toHaveBeenCalledWith(
    apiUrl + "/weather?latitude=22.5726&longitude=88.3639",
    { signal: undefined },
  );
});
