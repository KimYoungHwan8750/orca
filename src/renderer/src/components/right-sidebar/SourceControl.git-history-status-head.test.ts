import { describe, expect, it } from 'vitest'
import { shouldRefreshGitHistoryForStatusHead } from './SourceControl'

// Why: git history is refreshed after an in-app commit and when the Commits
// panel's own effect deps change, but nothing watches for a HEAD move made
// outside Orca. `.git` is deliberately excluded from the worktree file watcher
// (WATCHER_IGNORE_DIRS), so a `git reset`, rebase, checkout or commit run in the
// embedded terminal left the Commits list stale until the panel was collapsed
// and reopened. Status polling already carries HEAD, so it is the signal.
describe('shouldRefreshGitHistoryForStatusHead', () => {
  const base = { baseRef: 'origin/main', worktreeId: 'wt-1' }

  it('refreshes when git status observes a new head for the same worktree and base', () => {
    expect(
      shouldRefreshGitHistoryForStatusHead(
        { ...base, statusHead: 'old-head' },
        { ...base, statusHead: 'new-head' }
      )
    ).toBe(true)
  })

  it('refreshes when an external reset moves head backwards', () => {
    // `git reset HEAD^` leaves the working tree untouched, so no file event can
    // stand in for this — only the head sha changes.
    expect(
      shouldRefreshGitHistoryForStatusHead(
        { ...base, statusHead: 'commit-2' },
        { ...base, statusHead: 'commit-1' }
      )
    ).toBe(true)
  })

  it('does not refresh on the first observation', () => {
    // The panel's own effect already fetches on open; refreshing here too would
    // shell out to git twice.
    expect(shouldRefreshGitHistoryForStatusHead(null, { ...base, statusHead: 'head' })).toBe(false)
  })

  it('does not refresh when head is unknown', () => {
    expect(
      shouldRefreshGitHistoryForStatusHead(
        { ...base, statusHead: 'old-head' },
        { ...base, statusHead: null }
      )
    ).toBe(false)
  })

  it('does not refresh when head is unchanged', () => {
    expect(
      shouldRefreshGitHistoryForStatusHead(
        { ...base, statusHead: 'same-head' },
        { ...base, statusHead: 'same-head' }
      )
    ).toBe(false)
  })

  it('does not refresh across a worktree or base ref switch', () => {
    // Those transitions are already covered by the panel effect's deps.
    expect(
      shouldRefreshGitHistoryForStatusHead(
        { ...base, statusHead: 'old-head' },
        { baseRef: 'origin/main', statusHead: 'new-head', worktreeId: 'wt-2' }
      )
    ).toBe(false)
    expect(
      shouldRefreshGitHistoryForStatusHead(
        { ...base, statusHead: 'old-head' },
        { baseRef: 'origin/release', statusHead: 'new-head', worktreeId: 'wt-1' }
      )
    ).toBe(false)
  })
})
