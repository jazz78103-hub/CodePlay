import { blank, templates } from './templates.js';

const key = 'codeplay.workspace.v1';
let lastStored;
let lastState;
export function createProject(name, code = blank, template = '') {
  return { id: crypto.randomUUID(), name, code: { ...code }, template };
}

export function loadWorkspace() {
  const defaults = {
    theme: 'dark', auto: true, font: 14, language: 'html', device: 'desktop', split: 49,
    consoleHeight: 135, consoleCollapsed: false,
  };
  const starter = createProject('My Playground', templates['CodePlay Starter'], 'CodePlay Starter');
  let workspace = { projects: [starter], active: starter.id, preferences: defaults };
  try {
    lastStored = localStorage.getItem(key);
    const stored = JSON.parse(lastStored);
    const projects = new Map();
    for (const project of Array.isArray(stored?.projects) ? stored.projects : []) {
      if (typeof project?.id !== 'string' || typeof project.name !== 'string' || projects.has(project.id) ||
          !Object.keys(blank).every(language => typeof project.code?.[language] === 'string')) continue;
      projects.set(project.id, project);
    }
    if (projects.size) {
      const preferences = { ...defaults };
      for (const [name, defaultValue] of Object.entries(defaults)) {
        if (typeof stored.preferences?.[name] === typeof defaultValue) preferences[name] = stored.preferences[name];
      }
      workspace = { projects: [...projects.values()], active: projects.has(stored.active) ? stored.active : projects.keys().next().value,
        preferences };
    }
  } catch (error) {
    console.warn('CodePlay could not restore its workspace.', error);
  }
  lastState = JSON.stringify(workspace);
  return workspace;
}

export function saveWorkspace(workspace) {
  try {
    const existing = localStorage.getItem(key);
    const next = JSON.stringify(workspace);
    if (existing !== lastStored && existing !== next) return 'conflict';
    if (next !== lastState || existing === null) localStorage.setItem(key, next);
    lastStored = next === lastState && existing !== null ? existing : next;
    lastState = next;
    return 'saved';
  } catch {
    return 'unavailable';
  }
}
