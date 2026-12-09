import { useMemo, useRef, useState } from "react";
import { getGithubProfile } from "./services/githubApi";

const formatNumber = (value = 0) => new Intl.NumberFormat("en", { notation: value > 9999 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value);
const dateLabel = (value) => value ? new Date(value).toLocaleDateString("en", { month: "short", year: "numeric" }) : "—";

function Mark() {
  return <span className="brand-mark" aria-hidden="true"><span /><span /><span /><span /></span>;
}

function Icon({ name, size = 18 }) {
  const paths = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    arrow: <><path d="M7 17 17 7" /><path d="M7 7h10v10" /></>,
    repo: <><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 1 4 17.5z" /><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20" /><path d="M8 6h7" /></>,
    star: <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    code: <><path d="m16 18 6-6-6-6M8 6l-6 6 6 6M14 4l-4 16" /></>,
    globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></>,
    filter: <><path d="M4 7h16M7 12h10m-7 5h4" /></>,
    moon: <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
    github: <><path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 19 4.77 5.07 5.07 0 0 0 18.91 1S17.73.65 15 2.48a13.38 13.38 0 0 0-7 0C5.27.65 4.09 1 4.09 1A5.07 5.07 0 0 0 4 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 8 18.13V22" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.code}</svg>;
}

function Stat({ icon, label, value }) {
  return <div className="stat-item"><span className="stat-icon"><Icon name={icon} size={17} /></span><span className="stat-value">{formatNumber(value)}</span><span className="stat-label">{label}</span></div>;
}

function App() {
  const [username, setUsername] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("updated");
  const [language, setLanguage] = useState("all");
  const [visibleRepos, setVisibleRepos] = useState(8);
  const [dark, setDark] = useState(true);
  const [recent, setRecent] = useState([]);
  const controller = useRef(null);

  async function searchUser(value = username) {
    const clean = value.trim().replace(/^@/, "");
    if (!clean) { setError("Enter a GitHub username to get started."); return; }
    controller.current?.abort();
    const nextController = new AbortController();
    controller.current = nextController;
    setUsername(clean);
    setLoading(true);
    setError("");
    try {
      const data = await getGithubProfile(clean, nextController.signal);
      setResult(data);
      setRecent((items) => [clean, ...items.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 5));
      setQuery("");
      setLanguage("all");
      setVisibleRepos(8);
    } catch (err) {
      if (err.name !== "AbortError") setError(err.message || "Unable to load this profile.");
    } finally {
      if (!nextController.signal.aborted) setLoading(false);
    }
  }

  const profile = result?.profile;
  const languages = useMemo(() => {
    if (!result?.repositories?.length) return [];
    const counts = {};
    result.repositories.forEach((repo) => { if (repo.language) counts[repo.language] = (counts[repo.language] || 0) + 1; });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [result]);
  const languageTotal = languages.reduce((sum, item) => sum + item[1], 0);

  const repositories = useMemo(() => {
    if (!result) return [];
    const filtered = result.repositories.filter((repo) => {
      const matchesText = (repo.name + " " + (repo.description || "") + " " + (repo.topics || []).join(" ")).toLowerCase().includes(query.toLowerCase());
      const matchesLanguage = language === "all" || repo.language === language;
      return !repo.fork && matchesText && matchesLanguage;
    });
    return [...filtered].sort((a, b) => sort === "stars" ? b.stargazers_count - a.stargazers_count : sort === "name" ? a.name.localeCompare(b.name) : new Date(b.updated_at) - new Date(a.updated_at));
  }, [result, query, sort, language]);

  const totalStars = result?.repositories.reduce((sum, repo) => sum + repo.stargazers_count, 0) || 0;

  return (
    <div className={`app-shell ${dark ? "theme-dark" : "theme-light"}`}>
      <div className="ambient ambient-one" /><div className="ambient ambient-two" />
      <header className="topbar">
        <a className="brand" href="#" onClick={(e) => { e.preventDefault(); setResult(null); setError(""); }}><Mark /><span>git<span className="brand-accent">scope</span></span><span className="brand-beta">BETA</span></a>
        <nav className="nav-links"><a className="nav-active" href="#explore">Explore</a><a href="#about">About</a></nav>
        <div className="topbar-right"><span className="api-status"><i /> GitHub API connected</span><button className="theme-toggle" onClick={() => setDark(!dark)} aria-label="Toggle theme"><Icon name={dark ? "sun" : "moon"} size={17} /></button><a className="github-link" href="https://github.com" target="_blank" rel="noreferrer"><Icon name="github" size={17} /><span>GitHub</span><Icon name="arrow" size={13} /></a></div>
      </header>

      <main id="explore">
        <section className="hero">
          <div className="eyebrow"><span className="eyebrow-line" /> THE DEVELOPER GRAPH <span className="eyebrow-dot">✳</span> BUILT ON GITHUB</div>
          <h1>Explore the people<br />behind <span className="gradient-text">the code.</span></h1>
          <p className="hero-copy">A clearer view of developers, their work, and the open-source<br className="desktop-break" /> projects shaping what comes next.</p>
          <form className="search-form" onSubmit={(e) => { e.preventDefault(); searchUser(); }}>
            <span className="search-leading"><Icon name="github" size={20} /></span>
            <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Enter a GitHub username..." aria-label="GitHub username" />
            <span className="search-hint">↵</span>
            <button type="submit" disabled={loading}>{loading ? <><span className="spinner" /> Searching</> : <>Explore profile <Icon name="arrow" size={16} /></>}</button>
          </form>
          <div className="search-meta"><span><i className="tiny-green" /> No sign-in required</span><span>·</span><span>Public GitHub data</span><span>·</span><span>Free to explore</span></div>
          {recent.length > 0 && <div className="recent-searches"><span>RECENT</span>{recent.map((name) => <button key={name} onClick={() => searchUser(name)} disabled={loading}>@{name}</button>)}</div>}
          {error && <div className="error-message" role="alert">{error}</div>}
          {!profile && !loading && <div className="try-row"><span>TRY A PROFILE</span>{["torvalds", "sindresorhus", "gaearon"].map((name) => <button key={name} onClick={() => searchUser(name)}>{name} <Icon name="arrow" size={11} /></button>)}</div>}
          {loading && <div className="loading-note"><span className="spinner" /> Fetching profile and repositories from GitHub…</div>}
        </section>

        {profile && <section className="dashboard" aria-live="polite">
          <div className="section-kicker"><span className="live-dot" /> PROFILE OVERVIEW <span className="kicker-rule" /><span className="mono-label">01 / DEVELOPER</span></div>
          <div className="profile-panel">
            <div className="profile-main">
              <img className="avatar" src={profile.avatar_url} alt={`${profile.login}'s avatar`} />
              <div className="profile-identity"><div className="profile-name-row"><h2>{profile.name || profile.login}</h2>{profile.site_admin && <span className="verified">GITHUB STAFF</span>}</div><a className="handle" href={profile.html_url} target="_blank" rel="noreferrer">@{profile.login} <Icon name="arrow" size={12} /></a><p className="bio">{profile.bio || "No bio added yet. The work speaks for itself."}</p><div className="profile-meta">{profile.company && <span>⌘ {profile.company}</span>}{profile.location && <span>⌖ {profile.location}</span>}{profile.blog && <a href={profile.blog.startsWith("http") ? profile.blog : `https://${profile.blog}`} target="_blank" rel="noreferrer"><Icon name="globe" size={13} /> Website</a>}<span><Icon name="calendar" size={13} /> Joined {dateLabel(profile.created_at)}</span></div></div>
              <a className="view-profile" href={profile.html_url} target="_blank" rel="noreferrer">View on GitHub <Icon name="arrow" size={14} /></a>
            </div>
            <div className="stats-row"><Stat icon="repo" label="Public repos" value={profile.public_repos} /><Stat icon="users" label="Followers" value={profile.followers} /><Stat icon="users" label="Following" value={profile.following} /><Stat icon="star" label="Stars in loaded repos" value={totalStars} /></div>
          </div>

          <div className="insights-grid">
            <div className="content-panel repos-panel">
              <div className="panel-heading"><div><span className="panel-index">01</span><h3>Repositories</h3></div><span className="count-pill">{repositories.length} matches</span></div>
              <div className="repo-controls">
                <label className="repo-filter"><Icon name="search" size={15} /><input value={query} onChange={(e) => { setQuery(e.target.value); setVisibleRepos(8); }} placeholder="Search name, description or topic..." /></label>
                <label className="sort-select"><Icon name="filter" size={15} /><select value={sort} onChange={(e) => { setSort(e.target.value); setVisibleRepos(8); }} aria-label="Sort repositories"><option value="updated">Recently updated</option><option value="stars">Most stars</option><option value="name">Name A–Z</option></select></label>
                <label className="language-select"><select value={language} onChange={(e) => { setLanguage(e.target.value); setVisibleRepos(8); }} aria-label="Filter by language"><option value="all">All languages</option>{languages.map(([name]) => <option key={name} value={name}>{name}</option>)}</select></label>
              </div>
              <div className="repo-list">{repositories.slice(0, visibleRepos).map((repo) => <article className="repo-item" key={repo.id}>
                <div className="repo-title-row"><a href={repo.html_url} target="_blank" rel="noreferrer">{repo.name} <Icon name="arrow" size={12} /></a>{repo.archived && <span className="private-tag">ARCHIVED</span>}</div>
                <p>{repo.description || "No description provided."}</p>
                {repo.topics?.length > 0 && <div className="repo-topics">{repo.topics.slice(0, 4).map((topic) => <span key={topic}>{topic}</span>)}</div>}
                <div className="repo-meta">{repo.language && <span><i className="language-dot" />{repo.language}</span>}<span><Icon name="star" size={13} /> {formatNumber(repo.stargazers_count)}</span><span><Icon name="code" size={13} /> {formatNumber(repo.forks_count)}</span><span>Updated {dateLabel(repo.updated_at)}</span>{repo.license?.spdx_id && <span>{repo.license.spdx_id}</span>}</div>
              </article>)}{repositories.length === 0 && <div className="empty-repos"><strong>No repositories found</strong><span>Try another keyword or change the language filter.</span><button onClick={() => { setQuery(""); setLanguage("all"); }}>Clear filters</button></div>}</div>
              <div className="repo-pagination">{repositories.length > 0 && <span>Showing {Math.min(visibleRepos, repositories.length)} of {repositories.length} matching repositories</span>}{visibleRepos < repositories.length && <button onClick={() => setVisibleRepos((count) => count + 8)}>Load 8 more <span>↓</span></button>}</div>
            </div>
            <aside className="content-panel language-panel"><div className="panel-heading"><div><span className="panel-index">02</span><h3>Languages</h3></div><span className="count-pill">Top 5</span></div><p className="panel-subtitle">Share of repositories using each language. This counts repositories, not lines of code.</p>{languages.length ? <><div className="language-bars">{languages.slice(0, 5).map(([name, count], index) => <div className="language-row" key={name}><div className="language-label"><span>{name}</span><span>{Math.round(count / languageTotal * 100)}%</span></div><div className="bar-track"><span style={{ width: `${count / languageTotal * 100}%` }} className={`bar-fill bar-${index}`} /></div></div>)}</div><div className="language-footnote">{result.repositories.length} repositories returned by GitHub</div></> : <div className="empty-language">No language data available yet.</div>}<div className="insight-coming"><span className="spark">✳</span><div><strong>More insights are coming</strong><p>Repository recommendations, developer clusters, and activity patterns.</p></div><span className="soon-tag">SOON</span></div></aside>
          </div>
        </section>}

        <section className="bottom-strip" id="about"><div><span className="strip-icon">✳</span><span>OPEN SOURCE, MADE EXPLORABLE.</span></div><p>Built for curious developers. Powered by the GitHub API.</p><span className="mono-label">GITSCOPE / 2026</span></section>
      </main>
      <footer className="footer"><span>© 2026 GITSCOPE</span><span>MADE FOR THE LOVE OF BUILDING <span className="heart">♥</span></span><span>NOT AFFILIATED WITH GITHUB</span></footer>
    </div>
  );
}

export default App;