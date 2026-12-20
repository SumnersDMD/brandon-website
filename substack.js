const feed = document.getElementById('substack-feed');
const publication = document.getElementById('publication');
const template = document.getElementById('post-template');
const api = new URL('https://api.rss2json.com/v1/api.json');
api.searchParams.set('rss_url', publication.href + 'feed');

function postCard(post) {
  const card = template.content.firstElementChild.cloneNode(true);
  const link = new URL(post.link);
  if (link.origin !== publication.origin) throw new Error('Unexpected post URL');

  card.querySelectorAll('a').forEach(anchor => anchor.href = link.href);
  card.querySelector('h2 a').textContent = post.title;
  const time = card.querySelector('time');
  time.dateTime = post.pubDate.slice(0, 10);
  time.textContent = new Date(time.dateTime).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  });

  const description = (post.description || '').replace(/<[^>]*>/g, '').trim();
  card.querySelector('p').textContent = description.length > 120
    ? description.slice(0, 120) + '…' : description;

  const image = card.querySelector('img');
  const src = post.thumbnail || post.enclosure?.link;
  if (src?.startsWith('https://')) {
    image.onerror = () => image.remove();
    image.src = src;
  } else {
    image.remove();
  }
  return card;
}

async function loadPosts() {
  try {
    const response = await fetch(api, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Feed request failed');
    const data = await response.json();
    if (data.status !== 'ok' || !data.items?.length) throw new Error('Feed unavailable');
    feed.replaceChildren(...data.items.slice(0, 3).map(postCard));
  } catch {
    feed.textContent = 'Unable to load posts right now. Visit Fiery Horses using the link above.';
  }
}

loadPosts();
