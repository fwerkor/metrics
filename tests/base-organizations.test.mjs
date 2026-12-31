import assert from "node:assert/strict"
import test from "node:test"

import base, {fetchAuthenticatedOrganizationCount} from "../source/plugins/base/index.mjs"

function restWithPages(pages, calls) {
  return {
    orgs: {
      async listForAuthenticatedUser(options) {
        calls.push({route: "GET /user/orgs", options})
        return {data: pages[options.page - 1] ?? []}
      },
    },
  }
}

test("authenticated organization count includes private memberships and follows pagination", async () => {
  const calls = []
  const rest = restWithPages([
    Array.from({length: 100}, (_, index) => ({node_id: `public-${index}`})),
    [{node_id: "private-1"}, {node_id: "private-2"}],
  ], calls)

  assert.equal(await fetchAuthenticatedOrganizationCount(rest), 102)
  assert.deepEqual(calls, [
    {route: "GET /user/orgs", options: {per_page: 100, page: 1}},
    {route: "GET /user/orgs", options: {per_page: 100, page: 2}},
  ])
})

test("authenticated organization count accepts a zero-membership response", async () => {
  assert.equal(await fetchAuthenticatedOrganizationCount(restWithPages([[]], [])), 0)
})

test("authenticated organization count rejects repeated pages", async () => {
  const rest = restWithPages([
    Array.from({length: 100}, () => ({node_id: "duplicate"})),
  ], [])
  await assert.rejects(fetchAuthenticatedOrganizationCount(rest), /pagination did not advance/)
})

test("authenticated organization count rejects a failed request", async () => {
  const rest = {orgs: {async listForAuthenticatedUser() { throw new Error("read:org is missing") }}}
  await assert.rejects(fetchAuthenticatedOrganizationCount(rest), /read:org is missing/)
})

function baseFixture(login) {
  return {
    data: {base: {}},
    q: {base: "community"},
    login,
    graphql(query) {
      return {
        user: {
          login,
          createdAt: "2020-01-01T00:00:00Z",
          organizations: {totalCount: 1},
          repositories: {totalCount: 0, totalDiskUsage: 0, nodes: []},
          repositoriesContributedTo: {totalCount: 0, nodes: []},
          contributionsCollection: {},
        },
      }
    },
    rest: {
      search: {async commits() { return {data: {total_count: 0}} }},
      packages: {async listPackagesForUser() { throw new Error("no packages") }},
      orgs: {
        async listForAuthenticatedUser() {
          return {data: [{node_id: "private-1"}, {node_id: "private-2"}]}
        },
      },
    },
    queries: {
      base: {
        user() { return "query BaseUser {}" },
        ["user.x"]() { return "query BaseUserX {}" },
        repositories() { return "query BaseRepositories {}" },
      },
    },
    imports: {
      metadata: {
        plugins: {
          base: {
            inputs() { return {"repositories.batch": 100} },
            extras() { return false },
          },
        },
      },
    },
  }
}

const conf = {
  settings: {repositories: 0, plugins: {base: {parts: ["community"]}}},
}

test("base replaces an incomplete GraphQL count for the token owner", async () => {
  const fixture = baseFixture("fwerkor")
  await base(fixture, {...conf, authenticated: "fwerkor"})
  assert.equal(fixture.data.user.organizations.totalCount, 2)
})

test("base leaves another user's public GraphQL count untouched", async () => {
  const fixture = baseFixture("octocat")
  await base(fixture, {...conf, authenticated: "fwerkor"})
  assert.equal(fixture.data.user.organizations.totalCount, 1)
})
