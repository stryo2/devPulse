/** "owner/name" → { owner, name }; a bare name has no owner. */
export const splitRepoName = (full) => {
  const [owner, ...rest] = full.split("/")
  return rest.length ? { owner, name: rest.join("/") } : { owner: null, name: full }
}

/**
 * Joins summary repo counts ([{ repo, count }]) with repository metadata from
 * the GitHub details endpoint, matching "owner/name" or the bare name.
 */
export const joinRepos = (summaryRepos, detailRepos) => {
  const meta = new Map()

  for (const repo of detailRepos ?? []) {
    meta.set(repo.name, repo)
    meta.set(splitRepoName(repo.name).name, repo)
  }

  return (summaryRepos ?? []).map((entry) => {
    const info = meta.get(entry.repo) ?? meta.get(splitRepoName(entry.repo).name)
    return {
      repo: entry.repo,
      count: entry.count,
      language: info?.language ?? null,
      stars: info?.stars ?? null
    }
  })
}
