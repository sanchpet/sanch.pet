// A browser that asked not to be counted. count.js keeps that in localStorage (`skipgc`), which
// each site has its own; a cookie on the domain both sites share carries the choice between
// them. It holds the choice and nothing else: "t" not counted, "f" counted again.
export const FLAG = "skipgc"
export const TOGGLE = "#toggle-goatcounter"
export type Choice = "t" | "f"

const DOMAIN = "sanch.pet"
// Browsers keep a cookie 400 days at most; every visit writes it anew.
const MAX_AGE = 400 * 24 * 60 * 60

export function cookieChoice(cookies: string): Choice | undefined {
  for (const pair of cookies.split(";")) {
    const [name, value] = pair.trim().split("=")
    if (name === FLAG && (value === "t" || value === "f")) return value
  }
  return undefined
}

// A local build or a preview host gets a cookie of its own, with no domain.
export function cookieFor(choice: Choice, host: string, secure: boolean): string {
  const shared = host === DOMAIN || host.endsWith(`.${DOMAIN}`)
  return [
    `${FLAG}=${choice}`,
    "Path=/",
    `Max-Age=${MAX_AGE}`,
    "SameSite=Lax",
    ...(shared ? [`Domain=${DOMAIN}`] : []),
    ...(secure ? ["Secure"] : []),
  ].join("; ")
}

// Before count.js reads the flag: the cookie, when there is one, decides it for this site too;
// a flag set before the cookie existed is passed on to the other site.
export function agree(
  cookie: Choice | undefined,
  flagged: boolean,
): { flagged: boolean; cookie?: Choice } {
  if (cookie) return { flagged: cookie === "t", cookie }
  return flagged ? { flagged, cookie: "t" } : { flagged }
}
