import { entries } from './fixtures.mjs';

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const dateLabel = value => {
  const date = new Date(value);
  return `${date.getUTCDate()} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
};

export const published = collection => entries[collection]
  .map(item => ({ ...item, collection, date: item.publishedAt.slice(0, 10), url: `/${collection}/${item.publishedAt.slice(0, 10)}/${item.slug}/` }))
  .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt) || a.slug.localeCompare(b.slug));

export const allEntries = () => Object.keys(entries).flatMap(published);
