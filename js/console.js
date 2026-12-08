export function createConsole(output, counter) {
  let errors = 0;
  function clear() {
    errors = 0;
    counter.hidden = true;
    const empty = document.createElement('div');
    empty.className = 'log-empty';
    empty.textContent = 'No messages yet.';
    output.replaceChildren(empty);
  }

  function add(level, message) {
    output.querySelector('.log-empty')?.remove();
    const row = document.createElement('div');
    row.className = 'log-row';
    row.dataset.level = level;
    const time = document.createElement('time');
    time.textContent = new Date().toLocaleTimeString();
    const content = document.createElement('span');
    content.textContent = level.toUpperCase() + '  ' + message;
    row.append(time, content);
    output.append(row);
    if (output.childElementCount > 250) output.firstElementChild.remove();
    output.scrollTop = output.scrollHeight;
    if (level === 'error') {
      counter.hidden = false;
      counter.textContent = String(++errors);
    }
  }

  clear();
  return { add, clear };
}
