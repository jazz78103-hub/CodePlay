# CodePlay – Live Online Code Editor

CodePlay is a static browser playground for HTML, CSS, and JavaScript. Edit three files side by side with a live preview and console, or start from a small interactive template. Projects and preferences stay in the current browser.

## Features

- Monaco editing with syntax highlighting, suggestions, indentation, line numbers, bracket matching, and formatting.
- Manual or debounced automatic preview, full-screen output, fixed 768 px and 375 px device modes, and a resizable desktop split. Drag the divider above the console to resize it or collapse it to give the preview more room.
- Dark and light workspace themes, adjustable font size, file tabs, copy, and confirmation before resetting all three files.
- Multiple local projects with create, rename, save, delete, and session restoration.
- Import one file per language into a new project, or export three linked files in a ZIP.
- Preview console with logs, warnings, runtime errors, unhandled rejections, and a clear button.
- Interactive Portfolio, Login Form, Calculator, Landing Page, and To-Do List templates.

## Tech stack

HTML5, CSS3, vanilla JavaScript ES modules, Monaco Editor, Lucide, and LocalStorage. The app uses pinned Monaco and Lucide CDN assets. ZIP creation runs in the browser, with no additional library or build step.

## Run locally

Serve this directory over HTTP. With Python installed, run:

```sh
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000). A local static-server extension works too. Monaco and Lucide require internet access on a first load. If Monaco is unavailable, the editor falls back to a textarea and the preview and project tools remain available.

## Project structure

```text
CodePlay/
├── index.html
├── css/
│   ├── style.css
│   └── responsive.css
├── js/
│   ├── app.js         # Workspace state and UI actions
│   ├── editor.js      # Monaco models and editing controls
│   ├── preview.js     # Sandboxed rendering and message validation
│   ├── storage.js     # Local project and preference persistence
│   ├── console.js     # Preview console rendering
│   ├── templates.js   # Starter HTML, CSS, and JavaScript
│   ├── tooltips.js    # Pointer and keyboard tooltips
│   ├── html.js        # Shared preview and export document handling
│   └── zip.js         # Static project export
├── assets/
├── README.md
└── LICENSE
```

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| Ctrl / Cmd + Enter | Run preview |
| Ctrl / Cmd + S | Save locally |
| Alt + Shift + F | Format the active file |
| Ctrl / Cmd + M | Toggle Monaco Tab trapping |
| Left / Right on file tabs | Switch files |
| Left / Right on the splitter | Resize the workspace split |
| Up / Down on the console divider | Increase / decrease console height |
| Home / End on the console divider | Set minimum / maximum console height |
| Escape | Close an open dialog or exit full-screen preview |

## Screenshots

![CodePlay desktop workspace with the HTML editor, live preview, and console](assets/workspace.png)

Use the mobile preview control for a 375 px preview, or narrow the browser window to see the stacked workspace.

## Deploy to GitHub Pages

1. Create a GitHub repository and put this directory's contents at the root of its default branch.
2. Under **Settings → Pages**, choose **Deploy from a branch**, then select the default branch and **/ (root)**.
3. Save the settings and open the Pages URL when GitHub finishes deployment.

## Preview behavior

The iframe uses an opaque origin and permits scripts and client-side form handling. Its content policy restricts external subresources, network APIs, and form navigation in the preview document. Links can still navigate the iframe itself. The host validates console messages against the active frame, origin, per-run token, known levels, and payload size.

Projects are stored per origin and browser profile. If another tab saved a newer copy, CodePlay reports the conflict and keeps the current tab's edits in memory. Export them before reloading. ZIP export can also move projects from localhost to a published site.

The playground runs classic browser JavaScript. Imported files are limited to 1 MB per file. Use data URLs for small embedded images, fonts, and media. Preview code that blocks the browser event loop can make its tab unresponsive.

## Future improvements

- Import ZIP files and support multi-file projects with relative assets.
- Add opt-in link sharing and project backups.
- Add configurable preview policies and ES module support.

## License

MIT. See [LICENSE](LICENSE).
