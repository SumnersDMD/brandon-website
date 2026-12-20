// Substack only allows the embedded form on web origins.
if (location.protocol === "file:") document.querySelector("#subscribe iframe").remove();

const publication = 'https://brandoncolbert.substack.com';
const topics = {
  Theology: /theolog|salvation|apostle|christian|doubts|constantine|deconstruction|faith|spiritual/i,
  Literature: /literature|book|novel|poetry|review/i,
  Homesteading: /homestead|farm|goats?|garden/i,
  Outdoors: /outdoors|fishing|hunting|hiking|trout/i,
  Fiction: /fiction|short story|sheepherder/i
};
// Optional overrides keyed by the final part of a post URL.
const topicOverrides = {
  'its-ok-to-have-doubts': ['Theology', 'Literature'],
  'a-further-look-at-my-forthcoming': ['Theology', 'Literature']
};

const feed = document.querySelector('#substack-feed');
const statusLine = document.querySelector('#feed-status');
const featured = document.querySelector('#featured');
const reader = document.querySelector('#reader');

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function photo(src, alt = '') {
  const image = element('img');
  image.alt = alt;
  image.loading = 'lazy';
  image.onerror = () => image.remove();
  if (src?.startsWith('https://')) image.src = src;
  return image;
}

// Keep the feed markup inert. Copy only reading elements and safe URLs.
const allowed = new Set('p h2 h3 h4 blockquote ul ol li em strong b i br hr figure figcaption pre code sup sub'.split(' '));
function copyContent(source, target) {
  for (const child of source.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) {
      target.append(child.data);
      continue;
    }
    const tag = child.localName;
    if (!tag || ['script', 'style', 'iframe', 'svg', 'form', 'noscript'].includes(tag)) continue;
    const src = child.getAttribute('src');
    if (tag === 'img' && src?.startsWith('https://')) {
      target.append(photo(src, child.getAttribute('alt') || ''));
      continue;
    }
    const href = child.getAttribute('href');
    let node = target;
    if (tag === 'a' && href?.startsWith('https://')) {
      node = element('a');
      node.href = href;
    } else if (allowed.has(tag)) {
      node = element(tag);
    }
    if (node !== target) target.append(node);
    copyContent(child, node);
  }
}

function prepare(item) {
  const template = element('template');
  template.innerHTML = item.content || item.description || '';
  const body = element('div', '', 'article-body');
  copyContent(template.content, body);
  const text = body.textContent.trim().replace(/\s+/g, ' ');
  const summary = [item.title, item.description, ...item.categories || []].join(' ');
  const tags = topicOverrides[item.link.split('/').pop()] ||
    Object.keys(topics).filter(name => topics[name].test(summary));
  const date = new Date(item.pubDate.slice(0, 10)).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  });
  const minutes = Math.max(1, Math.ceil(text.split(/\s+/).length / 220));
  return { ...item, body, text, tags, search: (summary + ' ' + text).toLowerCase(),
    image: item.thumbnail || item.enclosure?.link || body.querySelector('img')?.src,
    meta: date + ' · ' + minutes + ' min read' };
}

function showPost(post) {
  const heading = element('h2', post.title);
  heading.id = 'reader-title';
  const original = element('a', 'Read on Substack ↗');
  original.href = post.link;
  reader.querySelector('article').replaceChildren(heading, element('p', post.meta, 'post-date'),
    original, post.body);
  reader.showModal();
  reader.scrollTop = 0;
}

function card(post, large = false) {
  const article = element('article', '', 'post-card');
  if (post.image) article.append(photo(post.image));
  const copy = element('div', '', 'post-copy');
  if (large) copy.append(element('p', 'Featured essay', 'eyebrow'));
  const limit = large ? 380 : 155;
  const excerpt = post.text.length > limit
    ? post.text.slice(0, limit).replace(/\s+\S*$/, '') + '…' : post.text;
  const open = element('button', 'Read post →');
  open.setAttribute('aria-label', 'Read ' + post.title);
  open.onclick = () => showPost(post);
  const title = element(large ? 'h2' : 'h3');
  const link = element('a', post.title);
  link.href = post.link;
  title.append(link);
  copy.append(element('div', post.meta, 'post-date'), title, element('p', excerpt), open);
  article.append(copy);
  return article;
}

function setupBlog(posts, info) {
  if (info.image) document.querySelector('.masthead > div').prepend(photo(info.image));
  if (info.description) document.querySelector('#description').textContent = info.description;
  const controls = document.querySelector('.filters');
  const search = controls.querySelector('input');
  const topic = controls.querySelector('select');
  const more = document.querySelector('#more');
  for (const name of Object.keys(topics)) topic.add(new Option(name, name));
  controls.hidden = false;
  let expanded = false;
  function render() {
    const query = search.value.trim().toLowerCase();
    const filtering = Boolean(query || topic.value);
    const matches = filtering ? posts.filter(post => post.search.includes(query) &&
      (!topic.value || post.tags.includes(topic.value))) : posts.slice(1);
    const visible = expanded || filtering ? matches : matches.slice(0, 6);
    featured.replaceChildren(...(filtering ? [] : [card(posts[0], true)]));
    feed.replaceChildren(...visible.map(post => card(post)));
    more.hidden = visible.length === matches.length;
    statusLine.textContent = filtering ? (matches.length
      ? matches.length + ' matching ' + (matches.length === 1 ? 'post' : 'posts')
      : 'No recent posts match. Try another topic or browse the archive.') : '';
  }
  search.oninput = topic.onchange = render;
  controls.querySelector('button').onclick = () => {
    search.value = topic.value = '';
    expanded = false;
    render();
    search.focus();
  };
  more.onclick = () => {
    expanded = true;
    render();
    feed.children[6].querySelector('a').focus();
  };
  render();
}

async function loadPosts() {
  try {
    const api = new URL('https://api.rss2json.com/v1/api.json');
    api.searchParams.set('rss_url', publication + '/feed');
    const response = await fetch(api, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Feed request failed');
    const data = await response.json();
    const items = data.items.filter(item => item.link?.startsWith(publication + '/p/'));
    if (!items.length) throw new Error('No posts available');
    statusLine.textContent = '';
    if (featured) setupBlog(items.slice(0, 10).map(prepare), data.feed);
    else feed.replaceChildren(...items.slice(0, 3).map(item => card(prepare(item))));
  } catch {
    const archive = element('a', 'Visit Fiery Horses ↗');
    archive.href = publication + '/archive';
    statusLine.replaceChildren('Posts are unavailable right now. ', archive);
  }
}
loadPosts();
