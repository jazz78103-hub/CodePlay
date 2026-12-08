const starter = {
  html: [
    '<main class="card">',
    '  <div class="mark" aria-hidden="true">&lt;/&gt;</div>',
    '  <p class="label">THE CODEPLAY STARTER</p>',
    '  <h1>Hello, developer<span>.</span></h1>',
    '  <p class="intro">A little space for big ideas. Edit the source',
    '    and watch your changes come to life.</p>',
    '  <button id="hello">Say hello <span>↗</span></button>',
    '  <p id="message" role="status"></p>',
    '</main>',
  ].join('\n'),
  css: [
    '* { box-sizing: border-box; }',
    'body {',
    '  margin: 0; min-height: 100vh; display: grid; place-items: center;',
    '  padding: 18px; background: #10111e; color: #f6f3ff;',
    '  font-family: system-ui, sans-serif;',
    '  background-image: radial-gradient(#2c2845 1px, transparent 1px);',
    '  background-size: 19px 19px;',
    '}',
    '.card { width: min(420px, 100%); text-align: center; padding: 25px 16px 17px;',
    '  background: #191a2d; border: 1px solid #34304d; border-radius: 15px; }',
    '.mark { display: grid; place-items: center; margin: 0 auto 13px;',
    '  width: 46px; height: 46px; border: 1px solid #504074; border-radius: 12px;',
    '  color: #bd9cff; background: #2b2345; font: bold 19px monospace; }',
    '.label { color: #b99aff; font-size: 9px; font-weight: 750; letter-spacing: 2px; }',
    'h1 { margin: 7px 0; font-size: clamp(25px, 6vw, 38px); letter-spacing: -.045em; }',
    'h1 span { color: #ad88ff; }',
    '.intro { color: #b1adc4; font-size: 13px; line-height: 1.55; max-width: 260px; margin: 0 auto 15px; }',
    'button { color: white; background: #7049dc; padding: 8px 13px; border-radius: 7px;',
    '  border: 1px solid #9878ef; cursor: pointer; font: 600 12px system-ui; }',
    'button:hover { background: #805aef; }',
    '#message { color: #bd9cff; margin: 5px 0 0; font-size: 12px; }',
  ].join('\n'),
  javascript: [
    'const button = document.querySelector("#hello");',
    'const message = document.querySelector("#message");',
    '',
    'button.addEventListener("click", () => {',
    '  message.textContent = "Hello from CodePlay!";',
    '  console.log("Hello from CodePlay!");',
    '});',
    '',
    'console.log("Preview ready. Happy coding!");',
  ].join('\n'),
};

const base = 'body{font:16px system-ui;margin:0;background:#f4f0ff;color:#241936;min-height:100vh;display:grid;place-items:center}main{box-sizing:border-box;width:min(90%,420px);padding:24px;background:white;border-radius:14px}button,input{font:inherit;padding:8px}button{background:#633bc7;color:white;border:0;border-radius:5px;cursor:pointer}label{display:block;margin:8px 0}input{max-width:100%;box-sizing:border-box}';
export const templates = {
  'CodePlay Starter': starter,
  'Portfolio': {
    html: '<main>\n  <header><p>FRONTEND DEVELOPER</p><h1>Alex Morgan</h1></header>\n  <p>I build accessible web experiences.</p>\n  <button id="show" aria-controls="work" aria-expanded="false">Show selected work</button>\n  <ul id="work" hidden><li>Design system</li><li>Personal website</li></ul>\n</main>',
    css: base + ' p{color:#5b4189}',
    javascript: 'const work = document.querySelector("#work");\nconst show = document.querySelector("#show");\nshow.onclick = () => {\n  work.hidden = !work.hidden;\n  show.textContent = work.hidden ? "Show selected work" : "Hide selected work";\n  show.setAttribute("aria-expanded", String(!work.hidden));\n};',
  },
  'Login Form': {
    html: '<main><h1>Sign in</h1><p>Demo form. Use sample values.</p><form>\n  <label>Email <input type="email" required></label>\n  <label>Password <input type="password" minlength="8" required></label>\n  <button>Check form</button>\n</form><p id="result" role="status"></p></main>',
    css: base + ' input{display:block;width:100%}',
    javascript: 'document.querySelector("form").onsubmit = (event) => {\n  event.preventDefault();\n  event.currentTarget.reset();\n  document.querySelector("#result").textContent = "Demo fields passed validation.";\n};',
  },
  'Calculator': {
    html: '<main><h1>Calculator</h1><form>\n  <label>First number <input id="a" type="number" step="any" required></label>\n  <label>Operation <select id="operator"><option>+</option><option>−</option><option>×</option><option>÷</option></select></label>\n  <label>Second number <input id="b" type="number" step="any" required></label>\n  <button>Calculate</button>\n</form><p><output></output></p></main>',
    css: base,
    javascript: 'const get = (id) => document.getElementById(id);\ndocument.querySelector("form").onsubmit = (event) => {\n  event.preventDefault();\n  const a = get("a").valueAsNumber;\n  const b = get("b").valueAsNumber;\n  const operation = get("operator").value;\n  const results = { "+": a + b, "−": a - b, "×": a * b, "÷": a / b };\n  document.querySelector("output").value = operation === "÷" && b === 0\n    ? "Cannot divide by zero" : results[operation];\n};',
  },
  'Landing Page': {
    html: '<main><p>STUDIO NOTES</p><h1>Make room for ideas.</h1><p>A weekly prompt for your next creative project.</p><button id="prompt">Get a prompt</button><p id="idea" role="status"></p></main>',
    css: base + ' main{background:#201536;color:#fff}h1{font-size:2.8rem;line-height:1}',
    javascript: 'const ideas = ["Design a one-page zine.", "Reimagine an everyday tool.", "Build a tiny visual diary."];\nlet index = 0;\ndocument.querySelector("#prompt").onclick = () => {\n  document.querySelector("#idea").textContent = ideas[index];\n  index = (index + 1) % ideas.length;\n};',
  },
  'To-Do List': {
    html: '<main><h1>To-do list</h1><form><label>New task <input required maxlength="120"></label><button>Add task</button></form><ul></ul></main>',
    css: base + ' li{margin:8px 0}li button{margin-left:8px}',
    javascript: 'const form = document.querySelector("form");\nconst input = form.querySelector("input");\nform.onsubmit = (event) => {\n  event.preventDefault();\n  const task = input.value.trim();\n  if (!task) return;\n  const item = document.createElement("li");\n  const remove = document.createElement("button");\n  remove.textContent = "Remove";\n  remove.setAttribute("aria-label", "Remove " + task);\n  remove.onclick = () => { item.remove(); input.focus(); };\n  item.append(task, remove);\n  document.querySelector("ul").append(item);\n  form.reset();\n  input.focus();\n};',
  },
};
export const blank = { html: '', css: '', javascript: '' };
