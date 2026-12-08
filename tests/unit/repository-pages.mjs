import {test} from "node:test"
import assert from "node:assert/strict"
import {fetchRepositoryPages} from "../../source/plugins/base/repository-pages.mjs"

test("first-page and later-page timeouts retry the same cursor and retain every repository", async () => {
  const calls = []
  const result = await fetchRepositoryPages({
    limit: 100, batch: 100,
    fetchPage: async ({cursor, first}) => {
      calls.push([cursor, first])
      if (first > 25 || (cursor === "25" && first > 12))
        throw new Error("API timeout")
      const start = Number(cursor)
      const end = Math.min(start + first, 71)
      return {nodes: Array.from({length: end - start}, (_, i) => start + i), pageInfo: {endCursor: String(end), hasNextPage: end < 71}}
    },
  })
  assert.deepEqual(result.nodes, Array.from({length: 71}, (_, i) => i))
  assert.deepEqual(calls.slice(0, 5), [[null, 100], [null, 50], [null, 25], ["25", 25], ["25", 12]])
})
test("small batches continue until the requested limit", async () => {
  const result = await fetchRepositoryPages({limit: 7, batch: 3, fetchPage: async ({cursor, first}) => {
    const start = Number(cursor)
    return {nodes: Array.from({length: first}, (_, i) => start + i), pageInfo: {endCursor: String(start + first), hasNextPage: true}}
  }})
  assert.deepEqual(result.nodes, [0, 1, 2, 3, 4, 5, 6])
})
test("an unrecoverable error is not silently converted to zero repositories", async () => {
  await assert.rejects(fetchRepositoryPages({limit: 100, batch: 2, fetchPage: async () => {throw new Error("API error")}}), /API error/)
})
