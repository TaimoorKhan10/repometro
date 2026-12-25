# RepoMetro

Turn any public GitHub repository into a subway map. Pick a station to browse files, save a 4,320-pixel poster, or put the map in your README.

**[Map your repo](https://repometro.publicmug1.chatgpt.site)** · [React at night](https://repometro.publicmug1.chatgpt.site/?repo=facebook/react&theme=Night) · [Python in blueprint](https://repometro.publicmug1.chatgpt.site/?repo=python/cpython&theme=Blueprint) · [Flask](https://repometro.publicmug1.chatgpt.site/)

[![Flask as a transit map with eight colored lines and 220 paths](flask.svg)](https://repometro.publicmug1.chatgpt.site/)

## Give someone a route through your code

- Each line groups a folder or a set of smaller folders. Click a line in the directory to isolate it.
- A hollow station opens one file. A dotted station groups nearby paths in alphabetical order. Search covers all files, including those without a printed label.
- The black track connects the lines visually. The map describes folders, not imports.
- Pick Paper, Night or Blueprint. Copy the link for a live default-branch map. Save the SVG or PNG for a fixed snapshot.

## Add a map to your README

Open the web app, export SVG, and save it as `metro.svg` in your repository. Replace OWNER and REPO in the link below.

```md
[![Explore the repository map](metro.svg)](https://repometro.publicmug1.chatgpt.site/?repo=OWNER/REPO)
```

To generate the map locally, clone RepoMetro and run its script from the root of the project you want to map. Requires Git and Node 18+. No package install or API key.

```sh
node /path/to/repometro/cli.cjs "owner/repo" metro.svg Night
```

The CLI reads tracked paths from the Git index. It writes the named output file, replacing it if present.

## Generate in GitHub Actions

After checking out your repository, add the following step. It writes an SVG in the runner workspace. It does not push changes to your branch. Pin a reviewed commit when using this in a production workflow.

```yaml
- uses: TaimoorKhan10/repometro@main
  with:
    theme: Blueprint
    output: metro.svg
```

## Privacy and limits

Public repository lookups fetch a recursive Git tree directly from GitHub. Anonymous rate limits apply. Incomplete trees are rejected. Use **Open folder** for private repositories or open `dist/index.html` offline. Local mode uses relative paths only, skips .git, node_modules, __pycache__ and .venv directories, and disables link sharing. Browser folder pickers may omit hidden files. Check filenames before publishing a poster.

The built-in example is derived from the [Flask 3.1.2 source distribution](https://pypi.org/project/Flask/3.1.2/) with PKG-INFO excluded. It carries only the path list. Live repository maps can change as their default branches move.

## Development

Open `dist/index.html` in a browser. Run `node test.cjs` to check URL parsing, XML escaping, deterministic grouping and conservation of every path in a 50,000-file fixture. The browser and command line share the same renderer in `dist/map.js`.
