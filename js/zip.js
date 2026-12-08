import { splitHtml } from './html.js';

const encoder = new TextEncoder();

function crc32(bytes) {
  let crc = -1;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ -1) >>> 0;
}

function header(size, signature) {
  const bytes = new Uint8Array(size);
  const view = new DataView(bytes.buffer);
  const u16 = (offset, value) => view.setUint16(offset, value, true);
  const u32 = (offset, value) => view.setUint32(offset, value, true);
  u32(0, signature);
  return { bytes, u16, u32 };
}

export function zipFiles(files) {
  const local = [];
  const directory = [];
  let offset = 0;
  let directorySize = 0;
  for (const [filename, content] of Object.entries(files)) {
    const name = encoder.encode(filename);
    const data = encoder.encode(content);
    const crc = crc32(data);
    const entry = header(30, 0x04034b50);
    entry.u16(4, 20); entry.u16(6, 0x800); entry.u16(12, 33);
    entry.u32(14, crc); entry.u32(18, data.length); entry.u32(22, data.length); entry.u16(26, name.length);
    local.push(entry.bytes, name, data);
    const record = header(46, 0x02014b50);
    record.u16(4, 20); record.u16(6, 20); record.u16(8, 0x800); record.u16(14, 33);
    record.u32(16, crc); record.u32(20, data.length); record.u32(24, data.length); record.u16(28, name.length);
    record.u32(42, offset);
    directory.push(record.bytes, name);
    offset += entry.bytes.length + name.length + data.length;
    directorySize += record.bytes.length + name.length;
  }
  const end = header(22, 0x06054b50);
  end.u16(8, directory.length / 2); end.u16(10, directory.length / 2);
  end.u32(12, directorySize); end.u32(16, offset);
  return new Blob([...local, ...directory, end.bytes], { type: 'application/zip' });
}

export function exportHtml(html) {
  const stylesheet = '<link rel="stylesheet" href="style.css">';
  const script = '<script src="script.js" defer></script>';
  const resources = stylesheet + '\n' + script;
  const { html: source, prefix, rest, root, head } = splitHtml(html);
  // Only consider leading document markup. Tag-like strings in scripts and comments
  // must not determine where dependencies are inserted.
  if (head) {
    return '<!doctype html>\n' + prefix + '\n' + resources + '\n' + rest;
  }
  if (root || /^<body(?=[\s>])/i.test(rest)) {
    return '<!doctype html>\n' + prefix + '<head>\n' + resources + '\n</head>\n' + rest;
  }
  return '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>CodePlay Project</title>\n' +
    resources + '\n</head>\n<body>\n' + source + '\n</body>\n</html>\n';
}
