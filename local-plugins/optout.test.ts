import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { agree, cookieChoice, cookieFor, type Choice } from "./optout"

describe("cookieChoice", () => {
  it("reads the choice among other cookies", () => {
    assert.equal(cookieChoice("theme=dark; skipgc=t; a=b"), "t")
    assert.equal(cookieChoice("skipgc=f"), "f")
  })
  it("takes nothing else for a choice", () => {
    assert.equal(cookieChoice(""), undefined)
    assert.equal(cookieChoice("skipgc=yes"), undefined)
    assert.equal(cookieChoice("noskipgc=t"), undefined)
  })
})

describe("cookieFor", () => {
  it("is shared by both sites", () => {
    for (const host of ["sanch.pet", "ru.sanch.pet"]) {
      const cookie = cookieFor("t", host, true)
      assert.match(cookie, /^skipgc=t; /)
      assert.match(cookie, /; Domain=sanch\.pet/)
      assert.match(cookie, /; Secure/)
      assert.match(cookie, /; SameSite=Lax/)
      assert.match(cookie, /; Path=\//)
    }
  })
  it("stays on a local or preview host", () => {
    for (const host of ["localhost", "127.0.0.1", "notsanch.pet", "sanch.pet.example"]) {
      assert.doesNotMatch(cookieFor("t", host, false), /Domain|Secure/)
    }
  })
})

// Two sites with a flag each and one cookie between them, as a browser holds them.
function browser() {
  const flags: Record<string, boolean> = { en: false, ru: false }
  let cookie: Choice | undefined
  const visit = (site: "en" | "ru", toggle = false) => {
    const now = agree(cookie, flags[site])
    flags[site] = now.flagged
    cookie = now.cookie
    if (toggle) {
      flags[site] = !flags[site] // count.js
      cookie = flags[site] ? "t" : "f"
    }
    return flags[site]
  }
  return { flags, visit }
}

describe("the choice between the two sites", () => {
  it("made on one site holds on the other", () => {
    const b = browser()
    assert.equal(b.visit("en", true), true)
    assert.equal(b.visit("ru"), true)
  })
  it("made before there was a cookie is passed on", () => {
    const b = browser()
    b.flags.en = true
    assert.equal(b.visit("ru"), false)
    assert.equal(b.visit("en"), true)
    assert.equal(b.visit("ru"), true)
  })
  it("taken back on one site is taken back on the other, and stays so", () => {
    const b = browser()
    b.flags.en = b.flags.ru = true
    b.visit("ru")
    assert.equal(b.visit("ru", true), false)
    assert.equal(b.visit("en"), false)
    assert.equal(b.visit("ru"), false)
  })
  it("leaves a reader who never chose without a cookie", () => {
    assert.deepEqual(agree(undefined, false), { flagged: false })
  })
})

describe("the page script", () => {
  const src = readFileSync(new URL("./analytics.inline.ts", import.meta.url), "utf8")
  it("agrees the choice before count.js reads it", () => {
    assert.ok(src.indexOf("./optout.inline") > 0)
    assert.ok(src.indexOf("./optout.inline") < src.indexOf("./goatcounter/count.js"))
    assert.ok(src.indexOf("followToggle()") > src.indexOf("./goatcounter/count.js"))
  })
})
