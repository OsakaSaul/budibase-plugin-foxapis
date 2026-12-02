import { describe, it, expect, jest, beforeEach } from "@jest/globals"

jest.mock("node-fetch")
import fetch from "node-fetch"
import FoxAPIs from "../src"

const mockFetch = fetch as unknown as jest.Mock<any>

function reply(body: unknown, status = 200) {
  return Promise.resolve({ ok: status < 400, status, text: () => Promise.resolve(JSON.stringify(body)) })
}

// Queries are called as Budibase calls them: fields as strings, empty ones as "".
describe("FoxAPIs datasource", () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  it("finds an email with the key as a bearer token", async () => {
    mockFetch.mockReturnValue(reply({ email: "a@example.com", status: "verified" }))
    const integration = new FoxAPIs.integration({ apiKey: "demo" })
    const out = await integration.findEmail({ website: "example.com", name: "" })
    expect(out).toEqual([{ email: "a@example.com", status: "verified" }])
    const [url, init] = mockFetch.mock.calls[0] as any[]
    expect(url).toBe("https://api.foxapis.com/v1/find_email")
    expect(init.headers.Authorization).toBe("Bearer demo")
    expect(JSON.parse(init.body)).toEqual({ website: "example.com" })
  })

  it("lists Form D raises with only the filled filters", async () => {
    mockFetch.mockReturnValue(reply({ records: [{ issuer: "Acme" }, { issuer: "Beta" }] }))
    const integration = new FoxAPIs.integration({ apiKey: "demo" })
    const out = await integration.formDRaises({ state: "CA", industry: "", amountMin: "1000000", limit: "" })
    expect(out.length).toBe(2)
    const [url] = mockFetch.mock.calls[0] as any[]
    expect(url).toBe("https://api.foxapis.com/v1/raises/form-d/list?state=CA&amount_min=1000000&limit=10")
  })

  it("says what is missing", async () => {
    const integration = new FoxAPIs.integration({ apiKey: "demo" })
    await expect(integration.findEmail({ website: "" })).rejects.toThrow("Website is required")
    const keyless = new FoxAPIs.integration({ apiKey: "" })
    await expect(keyless.formDRaises({})).rejects.toThrow("Enter your FoxAPIs key")
  })

  it("surfaces API errors", async () => {
    mockFetch.mockReturnValue(reply({ detail: "no credits" }, 402))
    const integration = new FoxAPIs.integration({ apiKey: "demo" })
    await expect(integration.formDRaises({})).rejects.toThrow("402")
  })

  it("reports a failed connection check", async () => {
    mockFetch.mockReturnValue(reply({}, 500))
    const integration = new FoxAPIs.integration({ apiKey: "demo" })
    expect((await integration.testConnection()).connected).toBe(false)
  })
})
