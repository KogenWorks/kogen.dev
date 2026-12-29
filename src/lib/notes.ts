import { getCollection, type CollectionEntry } from 'astro:content';

export async function visibleNotes() {
 const includeDrafts = import.meta.env.DEV || import.meta.env.KOGEN_INCLUDE_DRAFTS === 'true';
 return (await getCollection('notes', ({data}) => includeDrafts || data.status === 'published'))
  .sort((a,b) => (b.data.publishedAt?.getTime() ?? 0) - (a.data.publishedAt?.getTime() ?? 0) || a.id.localeCompare(b.id));
}

const linkedNotes = (note: CollectionEntry<'notes'>) =>
 new Set([...(note.body ?? '').matchAll(/\/notes\/\d{4}-\d{2}-\d{2}\/([a-z0-9-]+)/g)].map((match) => match[1]));

export async function notesWithRelated() {
 const notes = await visibleNotes();
 const links = new Map(notes.map((note) => [note.id, linkedNotes(note)]));
 const score = (note: CollectionEntry<'notes'>, other: CollectionEntry<'notes'>) => {
  const linked = links.get(note.id)!.has(other.id) || links.get(other.id)!.has(note.id);
  const shared = [...new Set(note.data.topics)].filter((topic) => other.data.topics.includes(topic));
  return shared.reduce(
   (sum, topic) => sum + 1 + Number(topic === note.data.topics[0]) + Number(topic === other.data.topics[0]),
   linked ? 2 : 0,
  );
 };

 return notes.map((note) => ({
  note,
  related: notes
   .filter((other) => other.id !== note.id)
   .map((other) => ({ other, score: score(note, other) }))
   .filter((candidate) => candidate.score > 0)
   .sort((a, b) => b.score - a.score)
   .slice(0, 3)
   .map(({ other }) => other),
 }));
}

export const noteDateLabel = (date: Date) => date.toLocaleDateString('en-GB', {day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});

export function notePath(note: CollectionEntry<'notes'>) {
 const date = note.data.publishedAt;
 if (!date && note.data.status === 'published') {
  throw new Error(`Published note ${note.id} has no publication date.`);
 }
 const segment = date ? date.toISOString().slice(0, 10) : 'drafts';
 return `${segment}/${note.id}`;
}

export const noteUrl = (note: CollectionEntry<'notes'>) => `/notes/${notePath(note)}/`;
