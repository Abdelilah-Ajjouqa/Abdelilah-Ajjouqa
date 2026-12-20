// Reads public GitHub data with the GraphQL API and saves it to profile/data/github.json.
// Needs GITHUB_TOKEN (the Actions workflow passes its built-in token). Without one it exits quietly.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN is not set: skipping fetch. The cards will use sample data.');
  process.exit(0);
}
const { username } = JSON.parse(await readFile(here('./config.json'), 'utf8'));

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GitHub API: ${res.status} ${JSON.stringify(json.errors ?? json)}`);
  return json.data;
}

const main = await gql(
  `query($login: String!) {
    user(login: $login) {
      login name
      followers { totalCount }
      pullRequests { totalCount }
      issues { totalCount }
      contributionsCollection {
        contributionYears
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount contributionLevel } }
        }
      }
      repositories(ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, first: 100) {
        totalCount
        nodes {
          stargazerCount
          languages(first: 20, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name color } } }
        }
      }
    }
  }`,
  { login: username },
);
const u = main.user;

// all-time commits: one contributionsCollection per year
let commits = 0;
for (const year of u.contributionsCollection.contributionYears) {
  const d = await gql(
    `query($login: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $login) { contributionsCollection(from: $from, to: $to) { totalCommitContributions restrictedContributionsCount } }
    }`,
    { login: username, from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` },
  );
  commits += d.user.contributionsCollection.totalCommitContributions;
}

const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
const cal = u.contributionsCollection.contributionCalendar;
const days = cal.weeks.flatMap((w) =>
  w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount, level: LEVEL[d.contributionLevel] ?? 0 })),
);

const langs = new Map();
let stars = 0;
for (const r of u.repositories.nodes) {
  stars += r.stargazerCount;
  for (const e of r.languages.edges) {
    const cur = langs.get(e.node.name) ?? { name: e.node.name, color: e.node.color, size: 0 };
    cur.size += e.size;
    langs.set(e.node.name, cur);
  }
}

const out = {
  fetchedAt: new Date().toISOString().slice(0, 10),
  user: { login: u.login, name: u.name, followers: u.followers.totalCount },
  totals: { commits, prs: u.pullRequests.totalCount, issues: u.issues.totalCount, stars, repos: u.repositories.totalCount },
  calendar: { total: cal.totalContributions, days },
  languages: [...langs.values()].sort((a, b) => b.size - a.size),
};
await mkdir(here('./data/'), { recursive: true });
await writeFile(here('./data/github.json'), JSON.stringify(out, null, 2));
console.log(`Saved ${username}: ${commits} commits, ${out.totals.repos} repos, ${cal.totalContributions} contributions this year.`);
