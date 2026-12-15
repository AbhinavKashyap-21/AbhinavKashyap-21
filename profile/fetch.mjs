import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "config.json");
const DATA_DIR = path.join(__dirname, "data");
const OUT_PATH = path.join(DATA_DIR, "github.json");

const QUERY = `
query($login: String!) {
  user(login: $login) {
    followers {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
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
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
      totalCount
      nodes {
        stargazerCount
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
  }
}
`;

async function main() {
  const token = (process.env.GITHUB_TOKEN || "").trim();
  if (!token) {
    console.log("GITHUB_TOKEN not set; skipping fetch (sample data will be used if no cached github.json exists).");
    return;
  }

  const configRaw = await readFile(CONFIG_PATH, "utf8");
  const config = JSON.parse(configRaw);
  const username = config.username;

  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": `${username}-profile-cards`,
    },
    body: JSON.stringify({ query: QUERY, variables: { login: username } }),
  });

  if (!res.ok) {
    throw new Error(`GitHub GraphQL error: HTTP ${res.status} ${await res.text()}`);
  }

  const payload = await res.json();
  if (payload.errors?.length) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(payload.errors)}`);
  }

  const user = payload.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${username}" not found.`);
  }

  const cal = user.contributionsCollection.contributionCalendar;
  const days = cal.weeks.flatMap((w) => w.contributionDays);

  let totalStars = 0;
  const langMap = new Map();
  for (const repo of user.repositories.nodes || []) {
    totalStars += repo.stargazerCount || 0;
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name) continue;
      const prev = langMap.get(name) || { name, color: edge.node.color || "#E1141A", size: 0 };
      prev.size += edge.size || 0;
      langMap.set(name, prev);
    }
  }

  const languages = [...langMap.values()].sort((a, b) => b.size - a.size);

  const output = {
    fetchedAt: new Date().toISOString(),
    username,
    followers: user.followers?.totalCount || 0,
    stats: {
      commits:
        (user.contributionsCollection.totalCommitContributions || 0) +
        (user.contributionsCollection.restrictedContributionsCount || 0),
      prs: user.contributionsCollection.totalPullRequestContributions || 0,
      issues: user.contributionsCollection.totalIssueContributions || 0,
      stars: totalStars,
      repos: user.repositories.totalCount || 0,
    },
    totalContributions: cal.totalContributions || 0,
    days,
    languages,
  };

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(OUT_PATH, JSON.stringify(output, null, 2), "utf8");
  console.log(`Saved GitHub data for ${username} to ${path.relative(ROOT, OUT_PATH)}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
