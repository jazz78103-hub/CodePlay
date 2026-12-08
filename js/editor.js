const base = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.58.0/min/vs';
const filenames = { html: 'index.html', css: 'style.css', javascript: 'script.js' };

function loadMonaco() {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timeout = setTimeout(() => reject(new Error('Editor CDN timed out')), 12000);
    function fail(error) {
      clearTimeout(timeout);
      reject(error);
    }
    script.src = base + '/loader.js';
    script.onerror = () => fail(new Error('Editor CDN unavailable'));
    script.onload = () => {
      window.require.config({ paths: { vs: base } });
      window.require(['vs/editor/editor.main'], () => {
        clearTimeout(timeout);
        resolve(window.monaco);
      }, fail);
    };
    document.head.append(script);
  });
}

export function createEditor({ fallback, host, preferences, onChange, onPosition, onMode, onCommand }) {
  let language = preferences.language;
  let code = {};
  let monaco;
  let editor;
  let changing = false;
  let models = {};
  let views = {};
  const label = () => filenames[language];
  function reportPosition() {
    if (editor) {
      const position = editor.getPosition();
      if (position) onPosition(position.lineNumber, position.column);
    } else {
      const lines = fallback.value.slice(0, fallback.selectionStart).split('\n');
      onPosition(lines.length, lines.at(-1).length + 1);
    }
  }

  function setLanguage(next, initial = false) {
    if (!initial && editor) views[language] = editor.saveViewState();
    language = next;
    if (editor) {
      editor.setModel(models[language]);
      if (views[language]) editor.restoreViewState(views[language]);
    } else {
      fallback.value = code[language] ?? '';
      fallback.setSelectionRange(0, 0);
    }
    reportPosition();
  }

  function setCode(next) {
    code = { ...next };
    views = {};
    if (editor) {
      changing = true;
      editor.setModel(null);
      for (const model of Object.values(models)) model.dispose();
      models = Object.fromEntries(Object.entries(filenames).map(([kind, file]) =>
        [kind, monaco.editor.createModel(code[kind], kind, monaco.Uri.parse('file:///' + file))]));
      for (const model of Object.values(models)) model.updateOptions({ tabSize: 2, insertSpaces: true });
      changing = false;
    }
    setLanguage(language, true);
  }

  function setAppearance() {
    fallback.style.fontSize = preferences.font + 'px';
    if (!editor) return;
    monaco.editor.setTheme(preferences.theme === 'light' ? 'codeplay-light' : 'codeplay-dark');
    editor.updateOptions({ fontSize: preferences.font });
  }

  fallback.addEventListener('input', () => {
    code[language] = fallback.value;
    onChange(language, fallback.value);
    reportPosition();
  });
  for (const event of ['click', 'keyup', 'select']) fallback.addEventListener(event, reportPosition);
  setAppearance();

  loadMonaco().then(api => {
    monaco = api;
    monaco.editor.defineTheme('codeplay-dark', {
      base: 'vs-dark', inherit: true,
      rules: [{ token: 'tag', foreground: 'C6A5FA' }, { token: 'attribute.name', foreground: '83B8FA' },
        { token: 'attribute.value', foreground: 'E8AC83' }],
      colors: { 'editor.background': '#141622', 'editor.foreground': '#E8E5F8', 'editor.lineHighlightBackground': '#202235',
        'editorLineNumber.foreground': '#777C99', 'editorLineNumber.activeForeground': '#D4C5F3', 'editorCursor.foreground': '#B697FF' },
    });
    monaco.editor.defineTheme('codeplay-light', { base: 'vs', inherit: true, rules: [], colors: {} });
    const hadFocus = document.activeElement === fallback;
    const offset = fallback.selectionStart;
    editor = monaco.editor.create(host, {
      model: null, automaticLayout: true, minimap: { enabled: false }, fontFamily: 'Consolas, monospace',
      scrollBeyondLastLine: false, padding: { top: 12, bottom: 12 }, lineHeight: 23,
      wordWrap: 'on', bracketPairColorization: { enabled: true }, accessibilitySupport: 'auto',
      ariaLabel: 'Source code editor', tabCompletion: 'on',
    });
    editor.onDidChangeModelContent(() => {
      if (changing || !editor.getModel()) return;
      code[language] = editor.getValue();
      onChange(language, code[language]);
    });
    editor.onDidChangeCursorPosition(reportPosition);
    const mod = monaco.KeyMod.CtrlCmd;
    for (const [id, key] of [['run', mod | monaco.KeyCode.Enter], ['save', mod | monaco.KeyCode.KeyS],
      ['format', monaco.KeyMod.Shift | monaco.KeyMod.Alt | monaco.KeyCode.KeyF]]) {
      editor.addAction({ id: 'codeplay.' + id, label: id[0].toUpperCase() + id.slice(1) + ' code', keybindings: [key], run: () => onCommand(id) });
    }
    fallback.hidden = true;
    host.hidden = false;
    setCode(code);
    setAppearance();
    editor.layout();
    editor.setPosition(editor.getModel().getPositionAt(offset));
    if (hadFocus) editor.focus();
    onMode(true);
  }).catch(() => onMode(false));

  async function format() {
    if (!editor) return false;
    const action = editor.getAction('editor.action.formatDocument');
    if (!action?.isSupported()) return false;
    await action.run();
    return true;
  }

  return { setCode, setLanguage, setAppearance, format, label };
}
