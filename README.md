<p align="center">
  <img src="assets/codeplay.svg" width="72" height="72" alt="CodePlay logo">
</p>

<h1 align="center">CodePlay – Live Online Code Editor</h1>

<p align="center">
  Write HTML, CSS, and JavaScript in a browser workspace with Monaco Editor, a live preview, and a console. Save projects locally, start from an interactive template, or export your work as a ZIP.
</p>

<p align="center">
  <img alt="HTML5" src="https://img.shields.io/badge/HTML5-E34F26?logo=html5&amp;logoColor=white">
  <img alt="CSS3" src="https://img.shields.io/badge/CSS3-1572B6?logo=css3&amp;logoColor=white">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&amp;logoColor=black">
  <img alt="Monaco Editor" src="https://img.shields.io/badge/Monaco%20Editor-007ACC?logo=visualstudiocode&amp;logoColor=white">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-7954EF"></a>
</p>

<p align="center">
  <strong><a href="https://jazz78103-hub.github.io/CodePlay/">Open the Live Demo</a></strong>
</p>

![CodePlay desktop workspace showing the HTML editor, live preview, and console](assets/workspace.png)

## Key features

- **Edit three files side by side with the preview.** Monaco provides syntax highlighting, autocomplete, auto-indentation, bracket matching, and formatting.
- **Run code on demand or automatically.** Resize the workspace, switch between desktop, tablet, and mobile preview widths, or open the preview full screen.
- **Inspect preview output.** Review logs, warnings, errors, and unhandled promise rejections in the resizable, collapsible console.
- **Manage and move projects.** Create, rename, and delete projects, restore your last session, import one file per language, and export a ZIP with linked HTML, CSS, and JavaScript.
- **Start from a working example.** Choose Portfolio, Login Form, Calculator, Landing Page, or To-Do List. Adjust the editor font size and switch between dark and light themes.

## Technology stack

| Layer | Technology |
| --- | --- |
| Interface | HTML5, CSS3, and vanilla JavaScript ES modules |
| Editing and icons | Monaco Editor 0.58.0 and Lucide 0.468.0, loaded from a CDN |
| Persistence | Browser LocalStorage for projects and preferences |
| Preview and export | Sandboxed iframe, `postMessage`, and browser Blob APIs |
| Hosting | GitHub Pages, with no build step or backend |

## Architecture

`app.js` connects the workspace controls to the editor models, project storage, and preview. It debounces automatic runs. The preview executes code in an iframe and sends console messages back to the workspace. Import and export work on the three source files in the browser.

```text
CodePlay/
├── index.html          # Workspace markup
├── css/
│   ├── style.css       # Theme, layout, and controls
│   └── responsive.css  # Narrow-screen layouts
├── js/
│   ├── app.js          # Workspace state and actions
│   ├── editor.js       # Monaco models and editing commands
│   ├── preview.js      # Iframe rendering and message validation
│   ├── console.js      # Preview console
│   ├── storage.js      # Project and preference persistence
│   ├── templates.js    # Starter projects
│   ├── tooltips.js     # Pointer and keyboard tooltips
│   ├── html.js         # Shared HTML document handling
│   └── zip.js          # Project archive generation
├── assets/
│   ├── codeplay.svg
│   └── workspace.png
├── .gitignore
├── README.md
└── LICENSE
```

## Run locally

With Git and Python 3 installed, run:

```sh
git clone https://github.com/jazz78103-hub/CodePlay.git
cd CodePlay
python -m http.server 8000
```

Open [http://localhost:8000/](http://localhost:8000/). On systems where Python 3 uses the `python3` command, run `python3 -m http.server 8000`.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| Ctrl / Cmd + Enter | Run the preview |
| Ctrl / Cmd + S | Save the current project locally |
| Alt + Shift + F | Format the active file |
| Ctrl / Cmd + M | Toggle whether Tab moves focus out of Monaco |
| Left / Right on file tabs | Switch files |
| Left / Right on the editor divider | Resize the editor and preview split |
| Up / Down on the console divider | Increase or decrease console height |
| Home / End on the console divider | Set minimum or maximum console height |
| Escape | Dismiss a tooltip, close a dialog, or exit full-screen preview |

## Browser testing

The release audit passed in **Google Chrome** and **Microsoft Edge**. Layouts were checked at **1366 × 768**, **1920 × 1080**, and an emulated **390 × 844** mobile viewport.

Checks covered Monaco editing and formatting, manual and automatic preview, console logging and errors, reload persistence, all starter templates, project management, import, ZIP export, keyboard controls, clipboard copy, and full-screen preview. The final primary regression run reported zero unexpected host console errors in both browsers.

## Security

- The preview runs in an iframe with an opaque origin. Its content security policy restricts external subresources, network APIs, and form navigation. Links can navigate within the iframe.
- The host validates the frame, origin, per-run token, message level, type, and size before displaying console output.
- Projects stay in browser storage. If another tab saves a newer workspace, CodePlay reports the conflict and keeps the current edits in memory so they can be exported.

## Known limitations

- The full editor and icons require CDN access. If Monaco is unavailable, plain-text editing and preview still work.
- Projects are stored per browser profile and origin. Export a ZIP to move a project between environments.
- The playground runs classic browser JavaScript. Import accepts one file per language, up to 1 MB each.
- JavaScript that blocks the browser event loop can make the preview tab unresponsive. Mobile layout testing used emulation.

## License

Released under the [MIT License](LICENSE).
