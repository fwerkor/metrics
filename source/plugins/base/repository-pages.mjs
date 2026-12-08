// Retry the same cursor on failure; a failed first page must never become an empty result.
export async function fetchRepositoryPages({limit, batch, fetchPage, onRetry = () => {}}) {
  const nodes = []
  let cursor = null
  while (nodes.length < limit) {
    const first = Math.min(batch, limit - nodes.length)
    let page
    try {
      page = await fetchPage({cursor, first})
    }
    catch (error) {
      if (first <= 1)
        throw error
      onRetry({first, cursor, error})
      batch = Math.max(1, Math.floor(first / 2))
      continue
    }
    if (!Array.isArray(page?.nodes))
      throw new Error("Invalid repository page")
    nodes.push(...page.nodes)
    const next = page.pageInfo?.endCursor ?? page.edges?.at(-1)?.cursor
    const more = page.pageInfo?.hasNextPage ?? (page.nodes.length === first && !!next)
    if (!more || nodes.length >= limit)
      break
    if (!next || next === cursor || !page.nodes.length)
      throw new Error("Repository pagination did not advance")
    cursor = next
  }
  return {nodes, batch}
}
