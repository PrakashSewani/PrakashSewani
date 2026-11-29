// Reads public GitHub data and derives the measurements the datasheet prints.

const QUERY = `query ($login: String!) {
  user(login: $login) {
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalPullRequestReviewContributions
      totalIssueContributions
      totalRepositoriesWithContributedCommits
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount weekday } }
      }
    }
    repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false,
                 orderBy: { field: PUSHED_AT, direction: DESC }) {
      nodes {
        name description url stargazerCount pushedAt isArchived
        primaryLanguage { name }
        defaultBranchRef {
          target {
            ... on Commit {
              history(first: 1) { totalCount nodes { messageHeadline messageBody committedDate } }
            }
          }
        }
      }
    }
  }
}`;

export async function fetchProfile(login, token) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      'user-agent': 'profile-datasheet',
    },
    body: JSON.stringify({ query: QUERY, variables: { login } }),
  });
  if (!res.ok) throw new Error(`GitHub GraphQL ${res.status} ${res.statusText}`);
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors));
  return derive(body.data.user, login);
}

// A merge commit's headline is boilerplate; the PR title is the first line of its body.
function headline(commit) {
  if (!commit) return null;
  let text = commit.messageHeadline;
  if (/^Merge (pull request|branch)/.test(text)) {
    // GitHub wraps a long headline into the body as "…rest", so skip that continuation line.
    const lines = (commit.messageBody ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines[0]?.startsWith('…')) lines.shift();
    text = lines[0] ?? 'Merged a pull request';
  }
  return { messageHeadline: text, committedDate: commit.committedDate };
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function derive(user, login) {
  const cc = user.contributionsCollection;
  const days = cc.contributionCalendar.weeks.flatMap((w) =>
    w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount, weekday: d.weekday })),
  );
  const weeks = cc.contributionCalendar.weeks.map((w) =>
    w.contributionDays.reduce((s, d) => s + d.contributionCount, 0),
  );

  // Streaks. Today may still be in progress, so a zero today doesn't break the current streak.
  let longest = 0;
  let run = 0;
  for (const d of days) {
    run = d.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].count > 0) current++;
    else if (i === days.length - 1) continue;
    else break;
  }

  const byWeekday = Array(7).fill(0);
  for (const d of days) byWeekday[d.weekday] += d.count;
  const busiest = byWeekday.indexOf(Math.max(...byWeekday));

  const peakDay = days.reduce((a, b) => (b.count > a.count ? b : a), days[0]);
  const fullWeeks = weeks.slice(1, -1); // first and last weeks are partial
  const sorted = [...fullWeeks].sort((a, b) => a - b);

  const repos = user.repositories.nodes
    .filter((r) => !r.isArchived)
    .map((r) => {
      const history = r.defaultBranchRef?.target?.history;
      return {
        name: r.name,
        description: r.description ?? '',
        url: r.url,
        stars: r.stargazerCount,
        pushedAt: r.pushedAt,
        language: r.primaryLanguage?.name ?? '—',
        commits: history?.totalCount ?? 0,
        lastCommit: headline(history?.nodes?.[0]),
      };
    });

  return {
    login,
    total: cc.contributionCalendar.totalContributions,
    commits: cc.totalCommitContributions,
    pullRequests: cc.totalPullRequestContributions,
    reviews: cc.totalPullRequestReviewContributions,
    issues: cc.totalIssueContributions,
    reposTouched: cc.totalRepositoriesWithContributedCommits,
    days,
    weeks,
    activeDays: days.filter((d) => d.count > 0).length,
    longestStreak: longest,
    currentStreak: current,
    busiestWeekday: WEEKDAYS[busiest],
    peakDay,
    weekMin: sorted[0] ?? 0,
    weekMedian: sorted[Math.floor(sorted.length / 2)] ?? 0,
    weekMax: sorted[sorted.length - 1] ?? 0,
    repos,
  };
}
