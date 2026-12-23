import type { APIRoute } from 'astro';
import { visibleAnnouncements, announcementUrl } from '../lib/announcements';
import { visibleNotes, noteUrl } from '../lib/notes';

const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: APIRoute = async () => {
  const entries = [
    ...(await visibleNotes()).map(entry => ({entry, path: noteUrl(entry)})),
    ...(await visibleAnnouncements()).map(entry => ({entry, path: announcementUrl(entry)})),
  ].filter(({entry}) => entry.data.status === 'published')
    .sort((a, b) => b.entry.data.publishedAt!.getTime() - a.entry.data.publishedAt!.getTime());
  const items = entries.map(({entry, path}) => {
    const url = new URL(path, 'https://kogen.dev').href;
    return `<item><title>${escape(entry.data.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${entry.data.publishedAt!.toUTCString()}</pubDate><description>${escape(entry.data.summary)}</description></item>`;
  }).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Kogen</title><link>https://kogen.dev/</link><description>Notes and announcements from Kogen.</description><language>en</language>${items}</channel></rss>`, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
