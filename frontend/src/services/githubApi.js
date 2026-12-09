const API_BASE = "https://api.github.com";

async function request(path, signal) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { Accept: "application/vnd.github+json" },
    signal,
  });

  if (response.status === 404) {
    throw new Error("We couldn't find that GitHub account. Check the username and try again.");
  }
  if (response.status === 403) {
    throw new Error("GitHub's unauthenticated API limit has been reached. Please wait a minute and try again.");
  }
  if (!response.ok) {
    throw new Error("Something went wrong while talking to GitHub. Please try again.");
  }
  return response.json();
}

export async function getGithubProfile(username, signal) {
  const cleanUsername = username.trim().replace(/^@/, "");
  if (!cleanUsername) throw new Error("Enter a GitHub username to get started.");

  const [profile, repositories] = await Promise.all([
    request(`/users/${encodeURIComponent(cleanUsername)}`, signal),
    request(`/users/${encodeURIComponent(cleanUsername)}/repos?per_page=100&sort=updated`, signal),
  ]);

  return { profile, repositories };
}