import { ConnectionInfo, IntegrationBase } from "@budibase/types"
import fetch from "node-fetch"

const BASE = "https://api.foxapis.com"

interface Config {
  apiKey: string
}

type Params = Record<string, string | number | undefined | null>

function clean(value: unknown): string {
  return value === undefined || value === null ? "" : String(value).trim()
}

// Budibase sends a query's fields as strings, and an empty field as "".
function number(value: unknown): number | undefined {
  const text = clean(value)
  if (!text) {
    return undefined
  }
  const parsed = Number(text)
  if (!Number.isFinite(parsed)) {
    throw new Error(`Not a number: ${text}`)
  }
  return parsed
}

// Rows for Budibase: a list answer is the rows, anything else is one row.
function rows(answer: any): any[] {
  if (Array.isArray(answer)) {
    return answer
  }
  for (const key of ["records", "results", "items", "data", "filings"]) {
    if (answer && Array.isArray(answer[key])) {
      return answer[key]
    }
  }
  return answer === null || answer === undefined ? [] : [answer]
}

class FoxAPIsIntegration implements IntegrationBase {
  private apiKey: string

  constructor(config: Config) {
    this.apiKey = clean(config?.apiKey)
  }

  async call(method: string, path: string, params: Params = {}, body?: Record<string, unknown>): Promise<any> {
    if (!this.apiKey) {
      throw new Error("Enter your FoxAPIs key in the datasource settings (free starting credits: https://foxapis.com/trial)")
    }
    const query = Object.entries(params)
      .filter(([, value]) => clean(value) !== "")
      .map(([key, value]) => `${key}=${encodeURIComponent(clean(value))}`)
      .join("&")
    const response = await fetch(`${BASE}${path}${query ? `?${query}` : ""}`, {
      method,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": "budibase-plugin-foxapis",
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    const text = await response.text()
    if (!response.ok) {
      throw new Error(`FoxAPIs answered ${response.status} to ${method} ${path}: ${text.slice(0, 300)}`)
    }
    return text ? JSON.parse(text) : null
  }

  // Budibase checks the datasource when it is saved; the key check costs no credits.
  async testConnection(): Promise<ConnectionInfo> {
    try {
      await this.call("GET", "/v1/util/health")
      if (!this.apiKey) {
        return { connected: false, error: "Enter your FoxAPIs key" }
      }
      return { connected: true }
    } catch (err: any) {
      return { connected: false, error: err.message }
    }
  }

  // POST /v1/find_email: the best email for a person at a company domain; charged only when one is found.
  async findEmail(query: { website: string; name?: string }) {
    const website = clean(query?.website)
    if (!website) {
      throw new Error("Website is required")
    }
    const body: Record<string, unknown> = { website }
    if (clean(query?.name)) {
      body.name = clean(query.name)
    }
    return rows(await this.call("POST", "/v1/find_email", {}, body))
  }

  // GET /v1/raises/form-d/list: SEC Form D private-placement raises, one row each.
  async formDRaises(query: {
    state?: string
    industry?: string
    amountMin?: string | number
    dateFrom?: string
    dateTo?: string
    limit?: string | number
  }) {
    return rows(
      await this.call("GET", "/v1/raises/form-d/list", {
        state: clean(query?.state),
        industry: clean(query?.industry),
        amount_min: number(query?.amountMin),
        date_from: clean(query?.dateFrom),
        date_to: clean(query?.dateTo),
        limit: number(query?.limit) ?? 10,
      })
    )
  }
}

export default FoxAPIsIntegration
