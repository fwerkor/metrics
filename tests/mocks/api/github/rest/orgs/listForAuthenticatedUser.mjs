/**Mocked data */
export default async function({faker}, target, that, [{per_page = 30, page = 1}]) {
  console.debug("metrics/compute/mocks > mocking rest api result > rest.orgs.listForAuthenticatedUser")
  const count = 2 + faker.number.int(3)
  return {
    status: 200,
    url: `https://api.github.com/user/orgs?per_page=${per_page}&page=${page}`,
    headers: {
      server: "GitHub.com",
      status: "200 OK",
      "x-oauth-scopes": "read:org",
    },
    data: page === 1 ? Array.from({length: count}, () => ({node_id: faker.string.uuid()})) : [],
  }
}
