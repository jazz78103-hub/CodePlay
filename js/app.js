import { createEditor } from './editor.js';
import { createPreview } from './preview.js';
import { createConsole } from './console.js';
import { createProject, loadWorkspace, saveWorkspace } from './storage.js';
import { blank, templates } from './templates.js';
import { exportHtml, zipFiles } from './zip.js';
import { installTooltips, setControlLabel } from './tooltips.js';

const $ = id => document.getElementById(id);
const workspace = loadWorkspace();
const prefs = workspace.preferences;
const current = () => workspace.projects.find(project => project.id === workspace.active);
const tabs = [...document.querySelectorAll('[data-lang]')];
const devices = [...document.querySelectorAll('button[data-device]')];
const dialog = $('dialog');
const output = createConsole($('console-log'), $('error-count'));
const icons = () => window.lucide?.createIcons();
const preview = createPreview($('viewport'), (level, text) => {
  if (level === 'ready') {
    if ($('preview-status').textContent === 'Running') $('preview-status').textContent = prefs.auto ? 'Live' : 'Manual';
  }
  else output.add(level, text);
});
if (!tabs.some(tab => tab.dataset.lang === prefs.language)) prefs.language = 'html';
if (!devices.some(button => button.dataset.device === prefs.device)) prefs.device = 'desktop';
prefs.theme = prefs.theme === 'light' ? 'light' : 'dark';
prefs.font = Math.max(11, Math.min(24, Number(prefs.font) || 14));
let runTimer, saveTimer, noticeTimer;

function notify(message) {
  clearTimeout(noticeTimer);
  $('notice').textContent = message;
  $('notice').hidden = false;
  noticeTimer = setTimeout(() => { $('notice').hidden = true; }, 3500);
}
function save() {
  clearTimeout(saveTimer);
  const result = saveWorkspace(workspace);
  const message = { saved: 'Saved locally', conflict: 'Not saved · workspace changed in another tab',
    unavailable: 'Not saved · local storage unavailable' }[result];
  $('save-status').dataset.state = result;
  $('save-status').lastElementChild.textContent = message;
}
function run() {
  clearTimeout(runTimer);
  output.clear();
  $('preview-status').textContent = 'Running';
  preview(current().code);
}
async function format() {
  try {
    notify(await editor.format() ? editor.label() + ' formatted' : 'Formatting requires Monaco support for this file.');
  } catch {
    notify('Formatting failed. Check the source for syntax errors.');
  }
}
function command(action) {
  if (action === 'run') run();
  if (action === 'save') {
    save();
    notify($('save-status').lastElementChild.textContent);
  }
  if (action === 'format') void format();
}
const editor = createEditor({
  fallback: $('fallback'), host: $('monaco'), preferences: prefs,
  onPosition: (line, col) => { $('position').textContent = 'Ln ' + line + ', Col ' + col; },
  onChange: (language, value) => {
    current().code[language] = value;
    $('save-status').lastElementChild.textContent = 'Saving…';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 240);
    clearTimeout(runTimer);
    $('preview-status').textContent = prefs.auto ? 'Updating' : 'Pending';
    if (prefs.auto) runTimer = setTimeout(run, 400);
  },
  onMode: ready => { if (!ready) notify('Monaco could not load. Plain-text editing is available.'); },
  onCommand: command,
});

function selectLanguage(language) {
  prefs.language = language;
  for (const tab of tabs) {
    const active = tab.dataset.lang === language;
    tab.setAttribute('aria-selected', active);
    tab.tabIndex = active ? 0 : -1;
    if (active) $('editor-body').setAttribute('aria-labelledby', tab.id);
  }
  $('language').textContent = { html: 'HTML', css: 'CSS', javascript: 'JavaScript' }[language];
  editor.setLanguage(language);
  save();
}
function selectDevice(device) {
  prefs.device = device;
  $('viewport').dataset.device = device;
  for (const button of devices) button.setAttribute('aria-pressed', button.dataset.device === device);
  save();
}
function theme() {
  document.documentElement.dataset.theme = prefs.theme;
  const icon = node('i');
  icon.dataset.lucide = prefs.theme === 'dark' ? 'sun' : 'moon';
  $('theme').replaceChildren(icon);
  setControlLabel($('theme'), prefs.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  editor.setAppearance();
  icons();
}
function activate(id) {
  workspace.active = id;
  $('project-name').textContent = current().name;
  editor.setCode(current().code);
  save();
  run();
}
function node(tag, text, className) {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  if (className) item.className = className;
  return item;
}
function button(text, action, className) {
  const item = node('button', text, className);
  item.type = 'button';
  item.onclick = action;
  return item;
}
function show(title, ...children) {
  $('dialog-title').textContent = title;
  $('dialog-body').replaceChildren(...children);
  if (!dialog.open) dialog.showModal();
  else $('dialog-body').querySelector('button:not(:disabled), input')?.focus();
}
function confirmAction(title, message, label, action, cancel = () => dialog.close()) {
  const cancelButton = button('Cancel', cancel);
  const actions = node('div', undefined, 'dialog-actions');
  actions.append(cancelButton, button(label, () => { dialog.close(); action(); }, 'primary'));
  show(title, node('p', message, 'dialog-copy'), actions);
  cancelButton.focus();
}
function nameProject(project) {
  const form = node('form', undefined, 'dialog-row');
  const input = node('input');
  input.setAttribute('aria-label', 'Project name');
  input.placeholder = 'Project name';
  input.required = true;
  input.maxLength = 60;
  input.value = project?.name ?? '';
  form.append(input, node('button', project ? 'Rename' : 'Create', 'primary'));
  input.oninput = () => input.setCustomValidity('');
  form.onsubmit = event => {
    event.preventDefault();
    const name = input.value.trim();
    if (!name) {
      input.setCustomValidity('Enter a project name.');
      input.reportValidity();
      return;
    }
    if (project) {
      project.name = name;
      $('project-name').textContent = current().name;
      save();
    } else {
      const fresh = createProject(name);
      workspace.projects.push(fresh);
      activate(fresh.id);
    }
    dialog.close();
  };
  show(project ? 'Rename project' : 'New project', form, button('Back to projects', manageProjects));
  input.focus();
  input.select();
}
function manageProjects() {
  const rows = workspace.projects.map(project => {
    const row = node('div', undefined, 'dialog-row');
    const active = project.id === workspace.active;
    const open = button(active ? 'Current' : 'Open', () => { dialog.close(); activate(project.id); });
    open.disabled = active;
    const rename = button('Rename', () => nameProject(project));
    const remove = button('Delete', () => confirmAction('Delete project?', 'Permanently delete “' + project.name + '” from this browser?', 'Delete', () => {
      workspace.projects = workspace.projects.filter(item => item.id !== project.id);
      if (!workspace.projects.length) workspace.projects.push(createProject('Untitled Project'));
      if (active) activate(workspace.projects[0].id);
      else save();
    }, manageProjects));
    rename.setAttribute('aria-label', 'Rename ' + project.name);
    remove.setAttribute('aria-label', 'Delete ' + project.name);
    row.append(node('strong', project.name), open, rename, remove);
    return row;
  });
  const actions = node('div', undefined, 'dialog-actions');
  actions.append(button('Save project', () => { dialog.close(); command('save'); }),
    button('New project', () => nameProject(), 'primary'));
  show('Your projects', ...rows, actions);
}
function showTemplates() {
  const grid = node('div', undefined, 'template-grid');
  for (const [name, code] of Object.entries(templates)) {
    grid.append(button(name, () => {
      const fresh = createProject(name, code, name);
      workspace.projects.push(fresh);
      dialog.close();
      activate(fresh.id);
      selectLanguage('html');
    }));
  }
  show('Starter templates', node('p', 'Choose a template to create a new project.', 'dialog-copy'), grid);
}
function settings(withFont) {
  const shortcuts = node('div', undefined, 'shortcut-list');
  for (const [description, keys] of [
    ['Run preview', 'Ctrl/⌘ + Enter'], ['Save project', 'Ctrl/⌘ + S'],
    ['Format current file', 'Alt + Shift + F'], ['Toggle Monaco Tab trapping', 'Ctrl/⌘ + M'],
    ['Close dialog or full-screen preview', 'Esc'],
  ]) {
    const row = node('div');
    row.append(node('span', description), node('kbd', keys));
    shortcuts.append(row);
  }
  const contents = [];
  if (withFont) {
    const label = node('label', 'Editor font size (px)', 'dialog-row');
    const input = node('input');
    input.type = 'number';
    input.min = 11;
    input.max = 24;
    input.value = prefs.font;
    input.onchange = () => {
      prefs.font = Math.max(11, Math.min(24, Math.round(input.valueAsNumber || 14)));
      input.value = prefs.font;
      editor.setAppearance();
      save();
    };
    label.append(input);
    contents.push(label, node('h2', 'Keyboard shortcuts'));
  }
  show(withFont ? 'Editor settings' : 'Keyboard shortcuts', ...contents, shortcuts);
}
async function importFiles(input) {
  const files = [...input.files];
  input.value = '';
  if (!files.length) return;
  const extensions = { html: 'html', htm: 'html', css: 'css', js: 'javascript' };
  const selected = new Map();
  for (const file of files) {
    const kind = extensions[file.name.split('.').at(-1).toLowerCase()];
    if (!Object.hasOwn(blank, kind) || selected.has(kind)) {
      notify('Choose up to one HTML, CSS, and JavaScript file.');
      return;
    }
    if (file.size > 1024 * 1024) {
      notify('Each imported file must be 1 MB or smaller.');
      return;
    }
    selected.set(kind, file);
  }
  try {
    const code = { ...blank };
    await Promise.all([...selected].map(async ([kind, file]) => { code[kind] = await file.text(); }));
    const matches = (kind, path) => selected.get(kind)?.name === path.replace(/^\.\//, '');
    const linkedTag = /<!--[\s\S]*?-->|<link(?=[\s/>])(?:[^>"']|"[^"]*"|'[^']*')*>|<(script|style|textarea|title)(?=[\s>])(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>/gi;
    const template = node('template');
    code.html = code.html.replace(linkedTag, (markup, rawTag) => {
      if (markup.startsWith('<!--') || (rawTag && rawTag.toLowerCase() !== 'script')) return markup;
      template.innerHTML = markup;
      const tag = template.content.firstElementChild;
      if (tag?.localName === 'link' && tag.relList.contains('stylesheet') && matches('css', tag.getAttribute('href') || '')) return '';
      if (tag?.localName === 'script' && !tag.textContent.trim() && matches('javascript', tag.getAttribute('src') || '')) return '';
      return markup;
    });
    const name = (selected.get('html') ?? files[0]).name.replace(/\.[^.]+$/, '').slice(0, 60) || 'Imported Project';
    const project = createProject(name, code);
    workspace.projects.push(project);
    activate(project.id);
    selectLanguage(selected.has('html') ? 'html' : selected.keys().next().value);
    notify('Files imported');
  } catch {
    notify('The selected files could not be read.');
  }
}
function download() {
  const code = current().code;
  const url = URL.createObjectURL(zipFiles({ 'index.html': exportHtml(code.html), 'style.css': code.css, 'script.js': code.javascript }));
  const link = node('a');
  link.href = url;
  link.download = (current().name.replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-|-$/g, '') || 'codeplay') + '.zip';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function syncFullscreen() {
  const panel = $('preview-panel');
  const active = document.fullscreenElement === panel || panel.classList.contains('expanded');
  $('fullscreen').setAttribute('aria-pressed', active);
  setControlLabel($('fullscreen'), active ? 'Exit full-screen preview' : 'Enter full-screen preview');
}
async function fullscreen() {
  const panel = $('preview-panel');
  if (document.fullscreenElement === panel) await document.exitFullscreen();
  else if (panel.classList.contains('expanded')) panel.classList.remove('expanded');
  else {
    try { await panel.requestFullscreen(); }
    catch { panel.classList.add('expanded'); }
  }
  syncFullscreen();
}
function setSplit(value) {
  prefs.split = Math.min(70, Math.max(30, Math.round(value)));
  $('workspace').style.setProperty('--split', prefs.split + '%');
  $('splitter').setAttribute('aria-valuenow', prefs.split);
}
const rightPanel = $('right-panel');
const consoleSplitter = $('console-splitter');
const consoleLog = $('console-log');
const consoleToggle = $('toggle-console');
const minimumConsoleHeight = 88;
const minimumPreviewHeight = 180;
const splitterTrackHeight = 12;

function syncConsoleSize(requestedHeight = prefs.consoleHeight) {
  const max = Math.max(minimumConsoleHeight, rightPanel.clientHeight - minimumPreviewHeight - splitterTrackHeight);
  const height = Math.min(max, Math.max(minimumConsoleHeight, Math.round(requestedHeight)));
  rightPanel.style.setProperty('--console-size', height + 'px');
  consoleSplitter.setAttribute('aria-valuemin', minimumConsoleHeight);
  consoleSplitter.setAttribute('aria-valuemax', max);
  consoleSplitter.setAttribute('aria-valuenow', height);
  return height;
}

function syncConsole() {
  const collapsed = prefs.consoleCollapsed === true;
  rightPanel.classList.toggle('console-collapsed', collapsed);
  consoleSplitter.hidden = collapsed;
  consoleLog.hidden = collapsed;
  consoleToggle.setAttribute('aria-expanded', !collapsed);
  setControlLabel(consoleToggle, collapsed ? 'Expand console' : 'Collapse console');
  const icon = node('i');
  icon.dataset.lucide = collapsed ? 'chevron-up' : 'chevron-down';
  consoleToggle.replaceChildren(icon);
  icons();
  syncConsoleSize();
  if (!collapsed) consoleLog.scrollTop = consoleLog.scrollHeight;
}

let consoleDrag;
consoleSplitter.onpointerdown = event => {
  if (event.button !== 0 || consoleDrag) return;
  consoleSplitter.focus();
  consoleSplitter.setPointerCapture(event.pointerId);
  consoleDrag = { y: event.clientY, height: $('console-panel').offsetHeight };
  rightPanel.classList.add('console-resizing');
};
consoleSplitter.onpointermove = event => {
  if (!consoleDrag || !consoleSplitter.hasPointerCapture(event.pointerId)) return;
  prefs.consoleHeight = syncConsoleSize(consoleDrag.height + consoleDrag.y - event.clientY);
};
consoleSplitter.onlostpointercapture = () => {
  consoleDrag = undefined;
  rightPanel.classList.remove('console-resizing');
  save();
};
consoleSplitter.onkeydown = event => {
  const height = Number(consoleSplitter.getAttribute('aria-valuenow'));
  const values = { ArrowUp: height + 16, ArrowDown: height - 16, Home: minimumConsoleHeight,
    End: Number(consoleSplitter.getAttribute('aria-valuemax')) };
  if (!Object.hasOwn(values, event.key)) return;
  event.preventDefault();
  prefs.consoleHeight = syncConsoleSize(values[event.key]);
  save();
};
new ResizeObserver(() => syncConsoleSize()).observe(rightPanel);

const actions = {
  projects: manageProjects, templates: showTemplates, import: () => $('files').click(), download,
  theme: () => { prefs.theme = prefs.theme === 'dark' ? 'light' : 'dark'; theme(); save(); },
  settings: () => settings(true), shortcuts: () => settings(false), run, format,
  clear: output.clear, fullscreen, 'close-dialog': () => dialog.close(),
  'toggle-console': () => {
    prefs.consoleCollapsed = !prefs.consoleCollapsed;
    syncConsole();
    save();
  },
  copy: async () => {
    try {
      await navigator.clipboard.writeText(current().code[prefs.language]);
      notify(editor.label() + ' copied');
    } catch {
      notify('Clipboard access was denied. Select and copy the text in the editor.');
    }
  },
  reset: () => confirmAction('Reset project code?', 'Restore the starter code for all three files. Projects created without a template will be emptied.', 'Reset code', () => {
    current().code = { ...(Object.hasOwn(templates, current().template) ? templates[current().template] : blank) };
    activate(workspace.active);
  }),
};
for (const [id, action] of Object.entries(actions)) $(id).addEventListener('click', action);
$('files').onchange = event => importFiles(event.target);
$('auto').checked = prefs.auto;
$('auto').onchange = event => {
  prefs.auto = event.target.checked;
  clearTimeout(runTimer);
  if (prefs.auto) run();
  else $('preview-status').textContent = 'Manual';
  save();
};
for (const button of devices) button.onclick = () => selectDevice(button.dataset.device);
tabs.forEach((tab, index) => {
  tab.onclick = () => selectLanguage(tab.dataset.lang);
  tab.onkeydown = event => {
    const indices = { ArrowLeft: (index + 2) % 3, ArrowRight: (index + 1) % 3, Home: 0, End: 2 };
    if (!Object.hasOwn(indices, event.key)) return;
    event.preventDefault();
    const next = tabs[indices[event.key]];
    selectLanguage(next.dataset.lang);
    next.focus();
  };
});
const splitter = $('splitter');
splitter.onpointerdown = event => {
  if (event.button !== 0) return;
  splitter.focus();
  splitter.setPointerCapture(event.pointerId);
};
splitter.onpointermove = event => {
  if (!splitter.hasPointerCapture(event.pointerId)) return;
  const bounds = $('workspace').getBoundingClientRect();
  setSplit((event.clientX - bounds.left) / bounds.width * 100);
};
splitter.onlostpointercapture = save;
splitter.onkeydown = event => {
  const values = { ArrowLeft: prefs.split - 2, ArrowRight: prefs.split + 2, Home: 30, End: 70 };
  if (!Object.hasOwn(values, event.key)) return;
  event.preventDefault();
  setSplit(values[event.key]);
  save();
};
document.addEventListener('fullscreenchange', syncFullscreen);
document.addEventListener('keydown', event => {
  if (event.defaultPrevented) return;
  if (event.key === 'Escape' && $('preview-panel').classList.contains('expanded')) {
    $('preview-panel').classList.remove('expanded');
    syncFullscreen();
  }
  if (dialog.open) return;
  const mod = event.ctrlKey || event.metaKey;
  const key = event.key.toLowerCase();
  const action = mod && key === 'enter' ? 'run' : mod && key === 's' ? 'save' :
    event.altKey && event.shiftKey && key === 'f' ? 'format' : '';
  if (!action) return;
  event.preventDefault();
  command(action);
});
window.addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
window.addEventListener('load', icons);
setSplit(Number(prefs.split) || 49);
prefs.consoleHeight = Number(prefs.consoleHeight) || 135;
syncConsole();
syncFullscreen();
theme();
installTooltips();
activate(workspace.active);
selectLanguage(prefs.language);
selectDevice(prefs.device);
