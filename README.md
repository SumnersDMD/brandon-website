# brandon-website
author page

## Fiery Horses

Run `python3 -m http.server 8000 --bind 127.0.0.1` in this folder and open
[the blog](http://127.0.0.1:8000/blog.html). Substack blocks the embedded form
on file URLs, so direct file previews use the subscription link instead.

- The public RSS feed loads through RSS2JSON. Updates may be cached. No account
  credentials are stored or required. Substack handles email signup.
- The homepage shows three posts. The blog features the newest post and shows
  the next six. Show more reveals the rest of the ten fetched posts.
- Search and topic filters cover those ten posts, including the featured one.
  Edit the keyword rules or add URL slugs to `topicOverrides` in `substack.js`.
  The reader displays the text and images available in the public feed.
- Edit the three links in the `.picks` section of `blog.html` to change the
  starter selections. They remain available when posts leave the feed.
- The subscription widgets and direct links live in `index.html` and
  `blog.html`. Changes to the publication itself require Substack access.
