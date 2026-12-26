import type { APIRoute } from 'astro';
import { visibleAnnouncements, announcementUrl } from '../lib/announcements';
import { visibleNotes, noteUrl } from '../lib/notes';

export const GET: APIRoute = async () => {
  const posts = await visibleAnnouncements();
  const notes = await visibleNotes();
  const dated = [
    ...notes.filter(note => note.data.status === 'published').map(note => ({path: noteUrl(note), modified: note.data.updatedAt ?? note.data.publishedAt})),
    ...posts.filter(post => post.data.status === 'published').map(post => ({path: announcementUrl(post), modified: post.data.updatedAt ?? post.data.publishedAt})),
  ];
  const pages = ['/', '/get-started/', '/providers/', '/origins/', '/notes/', '/announcements/', '/studio/'].map(path => ({path, modified: undefined}));
  const entries = [...pages, ...dated].map(({path, modified}) => `<url><loc>${new URL(path, 'https://kogen.dev').href}</loc>${modified ? `<lastmod>${modified.toISOString().slice(0, 10)}</lastmod>` : ''}</url>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</urlset>`, { headers: { 'Content-Type': 'application/xml' } });
};
