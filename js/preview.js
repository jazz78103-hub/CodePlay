import { splitHtml } from './html.js';

const version = 'codeplay-preview-v1';
const levels = new Set(['log', 'info', 'warn', 'error', 'debug', 'ready']);
const csp = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'";

function bootstrap(config) {
  const send = (level, text) => parent.postMessage({
    channel: config.version, token: config.token, level, text: String(text).slice(0, 4000),
  }, config.parentOrigin);

  function display(value) {
    if (typeof value === 'string') return value;
    if (value instanceof Error) return value.stack || value.message;
    if (value instanceof Element) return value.outerHTML.slice(0, 1000);
    if (typeof value !== 'object' || value === null) return String(value);
    try {
      const seen = new WeakSet();
      return JSON.stringify(value, (_, item) => {
        if (typeof item === 'bigint') return String(item) + 'n';
        if (item && typeof item === 'object') {
          if (seen.has(item)) return '[Circular]';
          seen.add(item);
        }
        return item;
      });
    } catch {
      return '[Unserializable value]';
    }
  }

  for (const level of ['log', 'info', 'warn', 'error', 'debug']) {
    const original = console[level].bind(console);
    console[level] = (...args) => {
      original(...args);
      send(level, args.map(display).join(' '));
    };
  }
  addEventListener('error', event => send('error', event.message || 'A preview resource failed to load.'), true);
  addEventListener('unhandledrejection', event => send('error', 'Unhandled promise rejection: ' + display(event.reason)));
  addEventListener('DOMContentLoaded', () => {
    const script = document.createElement('script');
    script.textContent = config.javascript + '\n//# sourceURL=codeplay-script.js';
    document.body.append(script);
    send('ready', '');
  }, { once: true });

  const style = document.createElement('style');
  style.textContent = config.css;
  document.head.append(style);
}

export function createPreview(container, onMessage) {
  let frame;
  let token;
  window.addEventListener('message', event => {
    if (!frame || event.source !== frame.contentWindow || event.origin !== 'null') return;
    const data = event.data;
    if (!data || typeof data !== 'object' || data.channel !== version || data.token !== token ||
        !levels.has(data.level) || typeof data.text !== 'string' || data.text.length > 4000) return;
    onMessage(data.level, data.text);
  });

  return function render(code) {
    token = crypto.randomUUID();
    const config = JSON.stringify({ css: code.css, javascript: code.javascript, version, token,
      parentOrigin: location.origin })
      .replace(/</g, '\\u003c');
    const bridge = '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<meta http-equiv="Content-Security-Policy" content="' + csp + '">' +
      '<script>(' + bootstrap.toString() + ')(' + config + ');</script>';
    const { html, prefix, rest, head } = splitHtml(code.html);
    frame = document.createElement('iframe');
    frame.title = 'Live code output';
    // Permit submit events for client-side demos. The preview CSP blocks form navigation.
    frame.setAttribute('sandbox', 'allow-scripts allow-forms');
    frame.referrerPolicy = 'no-referrer';
    // Install the policy before executable content and retain explicit head attributes.
    frame.srcdoc = '<!doctype html>' + (head ? prefix + bridge + rest : bridge + html);
    container.replaceChildren(frame);
  };
}
