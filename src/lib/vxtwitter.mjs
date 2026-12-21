function mapMediaItem(item) {
  const width = item?.size?.width || 1200;
  const height = item?.size?.height || 675;
  if (item.type === 'image') {
    return {
      type: 'photo',
      media_url_https: item.url,
      original_info: { width, height },
      ext_alt_text: item.altText || undefined,
    };
  }
  return {
    type: item.type === 'gif' ? 'animated_gif' : 'video',
    media_url_https: item.thumbnail_url || item.url,
    original_info: { width, height },
    video_info: {
      aspect_ratio: [width, height],
      variants: [{ content_type: 'video/mp4', bitrate: 1, url: item.url }],
    },
  };
}

function extractEntities(text) {
  const chars = Array.from(text);
  const codeUnitToPoint = new Map();
  let cp = 0;
  for (let cu = 0; cu < text.length; ) {
    codeUnitToPoint.set(cu, cp);
    const code = text.codePointAt(cu);
    cu += code > 0xffff ? 2 : 1;
    cp += 1;
  }
  codeUnitToPoint.set(text.length, cp);

  const user_mentions = [];
  for (const m of text.matchAll(/(?<![\w.])@([A-Za-z0-9_]{1,15})/g)) {
    const start = codeUnitToPoint.get(m.index);
    const end = codeUnitToPoint.get(m.index + m[0].length);
    user_mentions.push({ indices: [start, end], screen_name: m[1], name: m[1], id_str: '0' });
  }

  const urls = [];
  for (const m of text.matchAll(/https?:\/\/[^\s<>()]+/g)) {
    const raw = m[0].replace(/[.,!?;:]+$/, '');
    const start = codeUnitToPoint.get(m.index);
    const end = codeUnitToPoint.get(m.index + raw.length);
    const display_url = raw.replace(/^https?:\/\//, '').slice(0, 32) + (raw.replace(/^https?:\/\//, '').length > 32 ? '…' : '');
    urls.push({ indices: [start, end], url: raw, expanded_url: raw, display_url });
  }

  const hashtags = [];
  for (const m of text.matchAll(/(?<![\w&/])#([A-Za-z0-9_]+)/g)) {
    const start = codeUnitToPoint.get(m.index);
    const end = codeUnitToPoint.get(m.index + m[0].length);
    hashtags.push({ indices: [start, end], text: m[1] });
  }

  return {
    charsLength: chars.length,
    entities: { hashtags, user_mentions, urls, symbols: [] },
  };
}

function mapBase(raw) {
  const id = String(raw.tweetID);
  const text = raw.text || '';
  const { charsLength, entities } = extractEntities(text);
  const createdAt = raw.date_epoch
    ? new Date(raw.date_epoch * 1000).toISOString()
    : new Date(raw.date || Date.now()).toISOString();
  const mediaDetails = (raw.media_extended || []).map(mapMediaItem);

  return {
    __typename: 'Tweet',
    id_str: id,
    lang: raw.lang || 'en',
    created_at: createdAt,
    text,
    display_text_range: [0, charsLength],
    entities,
    user: {
      id_str: id,
      name: raw.user_name || raw.user_screen_name || 'Unknown',
      screen_name: raw.user_screen_name || 'unknown',
      profile_image_url_https: raw.user_profile_image_url || '',
      profile_image_shape: 'Circle',
      verified: false,
      is_blue_verified: false,
    },
    edit_control: {
      edit_tweet_ids: [id],
      editable_until_msecs: '0',
      is_edit_eligible: false,
      edits_remaining: '0',
    },
    isEdited: false,
    isStaleEdit: false,
    favorite_count: raw.likes ?? 0,
    conversation_count: raw.replies ?? 0,
    news_action_type: 'conversation',
    ...(mediaDetails.length ? { mediaDetails } : {}),
    ...(raw.replyingTo ? { in_reply_to_screen_name: raw.replyingTo } : {}),
    ...(raw.replyingToID ? { in_reply_to_status_id_str: String(raw.replyingToID) } : {}),
  };
}

export function mapVxTweet(raw) {
  if (!raw || !raw.tweetID) throw new Error('Invalid vxtwitter tweet payload');
  const mapped = mapBase(raw);
  if (raw.qrt && raw.qrt.tweetID) {
    const q = mapBase(raw.qrt);
    mapped.quoted_tweet = {
      ...q,
      reply_count: raw.qrt.replies ?? 0,
      retweet_count: raw.qrt.retweets ?? 0,
      self_thread: { id_str: q.id_str },
    };
  }
  return mapped;
}

export async function fetchVxTweet(id) {
  const res = await fetch(`https://api.vxtwitter.com/Twitter/status/${id}`, {
    headers: { 'User-Agent': 'kogen-dev-build/1.0' },
  });
  if (!res.ok) throw new Error(`vxtwitter HTTP ${res.status} for tweet ${id}`);
  const data = await res.json();
  return mapVxTweet(data);
}
