import test, { describe } from "node:test"
import assert from "node:assert"
import { anchorOf, cited, citationsIn, entryAt, linkified, type Citation } from "./citations"
import type { Reference } from "./sources-index"

describe("an address in a plain entry", () => {
  test("is set apart from the text around it", () => {
    assert.deepStrictEqual(linkified("L. Lamport. Paxos, 1998. https://doi.org/10.1145/279227"), [
      "L. Lamport. Paxos, 1998. ",
      { url: "https://doi.org/10.1145/279227" },
    ])
  })

  test("leaves the punctuation after it outside", () => {
    assert.deepStrictEqual(linkified("See (http://a.example/b_(c).pdf), and https://d.example/."), [
      "See (",
      { url: "http://a.example/b_(c).pdf" },
      "), and ",
      { url: "https://d.example/" },
      ".",
    ])
  })

  test("an entry without one is one piece, and a bare scheme is no address", () => {
    assert.deepStrictEqual(linkified("A <b>paper</b> & co"), ["A <b>paper</b> & co"])
    assert.deepStrictEqual(linkified("see https://"), ["see https://"])
    assert.deepStrictEqual(linkified(""), [])
  })
})

const cite = (text: string, names: string[], year: string): Citation => ({ text, names, year })

describe("a citation in the text", () => {
  test("one author, two, three and «et al.»", () => {
    assert.deepStrictEqual(citationsIn("Paxos [Lamport, 1998] and Raft."), [
      "Paxos [",
      cite("Lamport, 1998", ["Lamport"], "1998"),
      "] and Raft.",
    ])
    assert.deepStrictEqual(citationsIn("[Ongaro and Ousterhout, 2014]"), [
      "[",
      cite("Ongaro and Ousterhout, 2014", ["Ongaro", "Ousterhout"], "2014"),
      "]",
    ])
    assert.deepStrictEqual(citationsIn("[Fischer, Lynch, and Paterson, 1985]")[1], {
      text: "Fischer, Lynch, and Paterson, 1985",
      names: ["Fischer", "Lynch", "Paterson"],
      year: "1985",
    })
    assert.deepStrictEqual(citationsIn("[Fischer et al., 1985]")[1], {
      text: "Fischer et al., 1985",
      names: ["Fischer"],
      year: "1985",
    })
  })

  test("several works in one bracket, a year with a letter, a particle, Russian", () => {
    assert.deepStrictEqual(citationsIn("[Lamport, 1978; van Renesse & Schneider, 2004b]"), [
      "[",
      cite("Lamport, 1978", ["Lamport"], "1978"),
      "; ",
      cite("van Renesse & Schneider, 2004b", ["Renesse", "Schneider"], "2004b"),
      "]",
    ])
    assert.deepStrictEqual(citationsIn("[Иванов и Петров, 1998]")[1], {
      text: "Иванов и Петров, 1998",
      names: ["Иванов", "Петров"],
      year: "1998",
    })
    assert.deepStrictEqual(citationsIn("[Иванов и др., 1998]")[1], {
      text: "Иванов и др., 1998",
      names: ["Иванов"],
      year: "1998",
    })
  })

  test("ordinary brackets are not citations", () => {
    for (const text of [
      "a list [1, 2, 3] and [x]",
      "[sic]",
      "[see Lamport, 1998]",
      "[Lamport 1998]",
      "[Lamport, 98]",
      "[Lamport, 19985]",
      "[lamport, 1998]",
      "[Lamport, 1998; and more]",
      "[..] and [^1]",
      "Lamport, 1998",
    ]) {
      assert.deepStrictEqual(citationsIn(text), [], text)
    }
  })
})

describe("the entry a citation names", () => {
  const plain = (title: string): Reference => ({ title })
  const references: Reference[] = [
    plain("Leslie Lamport. Time, clocks, and the ordering of events. CACM, 21(7), 1978."),
    plain("Leslie Lamport. The part-time parliament. ACM TOCS, 16(2):133–169, 1998."),
    plain("Diego Ongaro and John Ousterhout. In search of an understandable consensus. 2014."),
    {
      slug: "courses/dist-sys",
      title: "Lamport 1998 in a title",
      author: "Martin Kleppmann",
      year: "2025",
    },
    { href: "https://ru.example/card", title: "Там", author: "Иван Иванов", year: "2014" },
  ]

  test("a plain entry by every surname and the year in its text", () => {
    assert.deepStrictEqual(cited(cite("", ["Lamport"], "1998"), references), [1])
    assert.deepStrictEqual(cited(cite("", ["Lamport"], "1978"), references), [0])
    assert.deepStrictEqual(cited(cite("", ["Ongaro", "Ousterhout"], "2014"), references), [2])
  })

  test("a card by its author and year, not by its title", () => {
    assert.deepStrictEqual(cited(cite("", ["Kleppmann"], "2025"), references), [3])
    assert.deepStrictEqual(cited(cite("", ["Иванов"], "2014"), references), [4])
  })

  test("whole words only: part of a surname, of a number or of a page range is no match", () => {
    assert.deepStrictEqual(cited(cite("", ["Lamp"], "1998"), references), [])
    assert.deepStrictEqual(cited(cite("", ["Lamport"], "133"), references), [1])
    assert.deepStrictEqual(cited(cite("", ["Lamport"], "13"), references), [])
    assert.deepStrictEqual(cited(cite("", ["Lamport"], "998"), references), [])
    assert.deepStrictEqual(cited(cite("", ["Lamport"], "1998a"), references), [])
    assert.deepStrictEqual(cited(cite("", ["Ongaro", "Lamport"], "2014"), references), [])
  })

  test("none and several are told apart by the caller", () => {
    assert.deepStrictEqual(cited(cite("", ["Chandra"], "1996"), references), [])
    const twice = [...references, plain("L. Lamport. Another one. 1998.")]
    assert.deepStrictEqual(cited(cite("", ["Lamport"], "1998"), twice), [1, 5])
  })

  test("entries are numbered from one, as a reader counts them", () => {
    assert.strictEqual(anchorOf(0), "source-1")
  })
})

describe("the entry a page address names", () => {
  test("is an entry of the bibliography, under the name its list gives it", () => {
    assert.strictEqual(entryAt(`#${anchorOf(3)}`), "source-4")
    assert.strictEqual(entryAt("#source-12"), "source-12")
  })

  test("any other address names none", () => {
    for (const hash of ["", "#", "#source-", "#source-0", "#source-4a", "#fn-1", "source-4"]) {
      assert.strictEqual(entryAt(hash), undefined, hash)
    }
  })
})
