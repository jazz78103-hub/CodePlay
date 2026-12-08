const trivia = String.raw`\s*(?:<!--[\s\S]*?-->\s*)*`;
const attributes = String.raw`(?=[\s>])(?:[^>"']|"[^"]*"|'[^']*')*>`;
const documentStart = new RegExp(trivia + '(<html' + attributes + ')?' + trivia + '(<head' + attributes + ')?', 'iy');

export function splitHtml(source) {
  const html = source.replace(/^\s*<!doctype[^>]*>/i, '');
  documentStart.lastIndex = 0;
  const [prefix, root, head] = documentStart.exec(html);
  return { html, prefix, rest: html.slice(prefix.length), root, head };
}
