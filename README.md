# Yan Liu

An academic personal website for [Yan LIU](https://yyan-l.github.io/).

## Updating the site

Open this repository in VS Code with `code .` and preview `index.html` in a browser. No build step is required.

| File | What to edit |
| --- | --- |
| `contents/profile.js` | Biography, education, awards, blog, tools and links. Empty optional fields are hidden. |
| `contents/publications.js` | Papers in reverse chronological order. Add a record for each new publication. |
| `static/yan-liu.jpg` | Profile photograph |
| `static/style.css` | Layout, typography and author highlight color |
| `static/art.js` | Molecular illustration |
| `static/main.js` | Navigation, publication filters and rendering |
| `cv/` | Optional résumé. Add a public PDF and set the profile's `cv` field to its path, e.g. `cv/Yan-Liu.pdf`. |

The initial 23 papers came from [Google Scholar](https://scholar.google.com/citations?user=S2sDersAAAAJ). The [sync workflow](https://github.com/yyan-L/yyan-L.github.io/actions/workflows/scholar.yml) runs on Mondays at 08:17 Singapore time. Use Run workflow on main to check immediately. It checks the newest 100 public Scholar records, adds missing titles and tries to enrich them with Crossref. Existing papers are retained. If Scholar is unavailable, the cloud job checks Crossref for journal papers explicitly linked to Yan Liu and ORCID 0009-0007-6279-4570. It never removes papers. New fallback records carry a source label until matched on Scholar. A failed lookup in both sources leaves the collection unchanged. Run node scripts/sync.mjs locally for a Scholar-only check. Run git pull --ff-only before editing locally. Use full names separated by a comma and space. Only the exact name **Yan Liu** is highlighted. Enter the DOI without its URL prefix.

## Publishing changes

GitHub Pages serves the repository root on `main`. After editing, review and publish changes from PowerShell.

```powershell
node scripts/sync.mjs --test
node --check contents/profile.js
node --check contents/publications.js
git diff
git add contents/profile.js contents/publications.js
git commit -m "Update academic profile and publications"
git push origin main
```

The directory structure was inspired by [Guobin Zhao’s academic website](https://github.com/sxm13/GuobinZhao.github.io).
