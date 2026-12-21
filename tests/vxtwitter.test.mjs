import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapVxTweet } from '../src/lib/vxtwitter.mjs';

test('mapVxTweet maps text, media, reply, and quoted tweet', () => {
  const mapped = mapVxTweet({
    tweetID: '123456',
    text: 'Check https://kogen.dev with @ultrathinktrash #kogen',
    date_epoch: 1796231307,
    lang: 'en',
    likes: 12,
    replies: 3,
    user_name: 'Almir',
    user_screen_name: 'ultrathinktrash',
    user_profile_image_url: 'https://pbs.twimg.com/profile_images/1/a.jpg',
    replyingTo: 'someone',
    replyingToID: '999',
    media_extended: [
      { type: 'image', url: 'https://pbs.twimg.com/media/abc.png', size: { width: 800, height: 600 }, altText: 'Shot' },
    ],
    qrt: {
      tweetID: '654321',
      text: 'Quoted text',
      date_epoch: 1796230000,
      lang: 'en',
      likes: 4,
      replies: 1,
      retweets: 2,
      user_name: 'Other',
      user_screen_name: 'other',
      user_profile_image_url: 'https://pbs.twimg.com/profile_images/2/b.jpg',
      media_extended: [],
    },
  });

  assert.equal(mapped.id_str, '123456');
  assert.equal(mapped.__typename, 'Tweet');
  assert.equal(mapped.mediaDetails.length, 1);
  assert.equal(mapped.mediaDetails[0].type, 'photo');
  assert.equal(mapped.in_reply_to_screen_name, 'someone');
  assert.equal(mapped.quoted_tweet.id_str, '654321');
  assert.equal(mapped.entities.urls.length, 1);
  assert.equal(mapped.entities.user_mentions.length, 1);
  assert.equal(mapped.entities.hashtags.length, 1);
});
