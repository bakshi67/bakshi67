import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const configPath = path.join(__dirname, 'config.json');
const outPath = path.join(__dirname, 'data', 'github.json');

const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
if (!token) {
  console.log('No GITHUB_TOKEN found; skipping GitHub API fetch (render will use sample data).');
  process.exit(0);
}

const config = JSON.parse(await fs.readFile(configPath, 'utf8'));
const username = config.username;

const query = `
query($login: String!) {
  user(login: $login) {
    login
    followers {
      totalCount
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: UPDATED_AT, direction: DESC }
    ) {
      totalCount
      nodes {
        name
        stargazerCount
        forkCount
        primaryLanguage {
          name
          color
        }
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalPullRequestReviewContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
    'User-Agent': `${username}-profile-cards`,
  },
  body: JSON.stringify({ query, variables: { login: username } }),
});

if (!res.ok) {
  const text = await res.text();
  throw new Error(`GitHub GraphQL error ${res.status}: ${text}`);
}

const payload = await res.json();
if (payload.errors?.length) {
  throw new Error(`GitHub GraphQL errors: ${JSON.stringify(payload.errors)}`);
}

const user = payload.data?.user;
if (!user) {
  throw new Error(`GitHub user "${username}" not found.`);
}

const contrib = user.contributionsCollection;
const repoNodes = user.repositories.nodes ?? [];
const stars = repoNodes.reduce((sum, r) => sum + (r.stargazerCount || 0), 0);

const langMap = new Map();
for (const repo of repoNodes) {
  for (const edge of repo.languages?.edges ?? []) {
    const name = edge.node?.name;
    if (!name) continue;
    const prev = langMap.get(name) || { name, color: edge.node.color || '#E1141A', size: 0 };
    prev.size += edge.size || 0;
    langMap.set(name, prev);
  }
}
const totalLangBytes = [...langMap.values()].reduce((s, l) => s + l.size, 0) || 1;
const languages = [...langMap.values()]
  .sort((a, b) => b.size - a.size)
  .map((l) => ({
    ...l,
    percent: Number(((l.size / totalLangBytes) * 100).toFixed(2)),
  }));

const weeks = contrib.contributionCalendar?.weeks ?? [];
const days = weeks.flatMap((w) => w.contributionDays ?? []);

function computeStreaks(allDays) {
  let longest = { count: 0, start: null, end: null, dates: [] };
  let run = 0;
  let runStart = null;
  let runDates = [];

  for (const day of allDays) {
    if (day.contributionCount > 0) {
      if (run === 0) {
        runStart = day.date;
        runDates = [];
      }
      run += 1;
      runDates.push(day.date);
      if (run >= longest.count) {
        longest = { count: run, start: runStart, end: day.date, dates: [...runDates] };
      }
    } else {
      run = 0;
      runStart = null;
      runDates = [];
    }
  }

  let current = { count: 0, start: null, end: null };
  if (allDays.length > 0) {
    let idx = allDays.length - 1;
    // Allow today to have 0 contributions so yesterday's active streak still counts
    if (allDays[idx].contributionCount === 0 && idx > 0 && allDays[idx - 1].contributionCount > 0) {
      idx -= 1;
    }
    if (allDays[idx].contributionCount > 0) {
      const end = allDays[idx].date;
      let start = end;
      let count = 0;
      while (idx >= 0 && allDays[idx].contributionCount > 0) {
        start = allDays[idx].date;
        count += 1;
        idx -= 1;
      }
      current = { count, start, end };
    }
  }

  return { currentStreak: current, longestStreak: longest };
}

const { currentStreak, longestStreak } = computeStreaks(days);

const data = {
  fetchedAt: new Date().toISOString(),
  username: user.login,
  stats: {
    commits: (contrib.totalCommitContributions || 0) + (contrib.restrictedContributionsCount || 0),
    pullRequests: contrib.totalPullRequestContributions || 0,
    issues: contrib.totalIssueContributions || 0,
    stars,
    repos: user.repositories.totalCount || repoNodes.length,
    followers: user.followers?.totalCount || 0,
  },
  languages,
  calendar: {
    totalContributions: contrib.contributionCalendar?.totalContributions || 0,
    weeks,
    currentStreak,
    longestStreak,
  },
};

await fs.mkdir(path.dirname(outPath), { recursive: true });
await fs.writeFile(outPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
console.log(`Saved GitHub data for ${username} to ${path.relative(rootDir, outPath)}`);
