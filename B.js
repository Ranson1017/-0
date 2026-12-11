const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const one = (selector, parent = document) => parent.querySelector(selector);
const nav = all('.rail a');
const sections = nav.map(link => one(link.hash));
const homeNav = one('.hero-nav');
const chapterPicker = document.createElement('select');
chapterPicker.className = 'chapter-picker';
chapterPicker.setAttribute('aria-label','跳转章节');
nav.forEach(link => chapterPicker.add(new Option(link.textContent, link.hash)));
chapterPicker.addEventListener('change', () => { location.hash = chapterPicker.value; });
one('.chapter-indicator').append(chapterPicker);
nav.slice(1).forEach(link => {
  const item = document.createElement('a');
  item.href = link.hash;
  item.textContent = link.dataset.index + ' / ' + link.textContent;
  homeNav?.append(item);
});

const create = (tag, className, text) => {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
};
function selectable(buttons, select) {
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => select(index));
    button.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const direction = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1;
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
        : (index + direction + buttons.length) % buttons.length;
      select(next);
      buttons[next].focus();
    });
  });
}
function mark(buttons, current) {
  buttons.forEach((button, index) => {
    button.setAttribute('aria-pressed', String(index === current));
    button.classList.toggle('active', index === current);
  });
}
const capabilities = all('.purpose-capabilities article');
const capIndex = create('div', 'cap-index');
const capButtons = capabilities.map((article, index) => {
  const button = create('button', '', String(index + 1).padStart(2, '0') + '  ' + one('h3', article).textContent);
  article.id = 'capability-' + (index + 1);
  button.setAttribute('aria-controls', article.id);
  capIndex.append(button);
  return button;
});
one('.purpose-capabilities').prepend(capIndex);
function capability(current) {
  mark(capButtons, current);
  capabilities.forEach((article, index) => { article.hidden = index !== current; });
}
selectable(capButtons, capability);
capability(0);

const ideaStill = create('img', 'idea-still');
ideaStill.src = '媒体/clip-1.jpg';
ideaStill.alt = '';
ideaStill.loading = 'lazy';
one('.input-panel').append(ideaStill);
const steps = all('.shot-step');
const thumbs = all('.thumb');
const tabs = all('.clip-tab');
const board = one('#boardImg');
const grid = one('#motion-grid');
const video = one('#motion-video');
const durations = steps.map(step => Number(one('.index span', step).textContent.match(/\d+/)[0]));
const videoCopy = create('div', 'motion-copy');
videoCopy.setAttribute('aria-live', 'polite');
one('.motion-layout').append(videoCopy);
tabs.forEach((tab, i) => {
  const name = create('span', 'clip-name', one('h3', steps[i]).textContent);
  const original = [...tab.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
  if (original) original.replaceWith(name);
});
const strip = create('div', 'edit-strip');
durations.forEach((duration, i) => {
  const n = i + 1;
  thumbs[i].style.setProperty('--duration', duration);
  tabs[i].style.setProperty('--duration', duration);
  const frame = create('figure', '');
  frame.style.setProperty('--duration', duration);
  const image = create('img', '');
  image.src = '媒体/clip-' + n + '.jpg';
  image.loading = 'lazy';
  image.alt = '';
  frame.append(image, create('figcaption', '', String(n).padStart(2, '0') + ' / ' + duration + ' 秒'));
  strip.append(frame);
});
one('.edit-versions').after(strip);

let currentSegment = -1;
function setSegment(index) {
  if (currentSegment === index) return;
  currentSegment = index;
  const n = index + 1;
  const step = steps[index];
  const title = one('h3', step).textContent;
  steps.forEach((article, i) => { article.hidden = i !== index; });
  mark(thumbs, index);
  mark(tabs, index);
  board.src = grid.src = '媒体/grid-' + n + '.jpg';
  board.alt = grid.alt = '第 ' + n + ' 段九宫格 · ' + title;
  video.pause();
  video.poster = '媒体/clip-' + n + '.jpg';
  video.dataset.src = '媒体/clip-' + n + '.mp4';
  if (video.hasAttribute('src')) video.src = video.dataset.src;
  video.setAttribute('aria-label', '第 ' + n + ' 段生成视频');
  videoCopy.replaceChildren(
    create('p', 'index', '第 ' + String(n).padStart(2, '0') + ' 段 / 共 8 段'),
    create('h3', '', title),
    create('p', '', one('.index span', step).textContent)
  );
  grid.classList.remove('revealing');
  requestAnimationFrame(() => grid.classList.add('revealing'));
}
selectable(thumbs, setSegment);
selectable(tabs, setSegment);
setSegment(0);

const players = all('video');
const visibility = new IntersectionObserver(entries => {
  entries.forEach(({target, isIntersecting}) => {
    if (isIntersecting && !target.hasAttribute('src')) target.src = target.dataset.src;
    if (!isIntersecting && !target.paused) target.pause();
  });
}, {threshold: .15});
players.forEach(player => {
  visibility.observe(player);
  player.addEventListener('play', () => players.filter(other => other !== player).forEach(other => other.pause()));
});
all('img').forEach(image => {
  image.addEventListener('error', () => image.parentElement.classList.add('is-missing'));
  image.addEventListener('load', () => image.parentElement.classList.remove('is-missing'));
});

const flowNodes = all('.oe-nodes>g');
flowNodes.forEach(node => {
  node.setAttribute('tabindex', '0');
  node.setAttribute('role', 'button');
  function focusNode() {
    const selected = !node.classList.contains('active');
    flowNodes.forEach(other => {
      other.classList.toggle('active', selected && other === node);
      other.setAttribute('aria-pressed', String(selected && other === node));
    });
  }
  node.setAttribute('aria-pressed', 'false');
  node.addEventListener('click', focusNode);
  node.addEventListener('keydown', event => {
    if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); focusNode(); }
  });
});
let scheduled = false;
function updateProgress() {
  scheduled = false;
  let current = 0;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top < innerHeight * .36) current = index;
  });
  nav.forEach((item, index) => {
    if (index === current) item.setAttribute('aria-current', 'location');
    else item.removeAttribute('aria-current');
  });
  one('#currentNum').textContent = nav[current].dataset.index;
  one('#currentName').textContent = nav[current].textContent;
  chapterPicker.value = nav[current].hash;
  const ratio = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
  one('#progress').style.transform = 'scaleX(' + Math.min(1, Math.max(0, ratio)) + ')';
}
function schedule() {
  if (!scheduled) { scheduled = true; requestAnimationFrame(updateProgress); }
}
addEventListener('scroll', schedule, {passive:true});
addEventListener('resize', schedule);
addEventListener('load', schedule);
updateProgress();
