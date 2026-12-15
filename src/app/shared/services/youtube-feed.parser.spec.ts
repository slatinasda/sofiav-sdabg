import { CHANNEL_AVATAR_URL, parseYouTubeFeed } from './youtube-feed.parser';

function buildFeed(entries: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom">
  <title>Mock channel</title>
  <author>
    <name>Църква София "В" - Слатина</name>
    <uri>https://www.youtube.com/channel/UCJGsHxYVN2cwmA9ds13vmyw</uri>
  </author>
  ${entries}
</feed>`;
}

const LIVE_ENTRY = `<entry>
  <id>yt:video:live123</id>
  <yt:videoId>live123</yt:videoId>
  <title>Богослужение НА ЖИВО</title>
  <link rel="alternate" href="https://www.youtube.com/watch?v=live123" />
  <published>2026-12-13T09:00:00+00:00</published>
  <media:group>
    <media:thumbnail url="https://i.ytimg.com/vi/live123/hqdefault.jpg" />
    <media:description>На живо</media:description>
  </media:group>
</entry>`;

const SHORTS_ENTRY = `<entry>
  <id>yt:video:short123</id>
  <yt:videoId>short123</yt:videoId>
  <title>Shorts clip</title>
  <link rel="alternate" href="https://www.youtube.com/shorts/short123" />
  <published>2026-12-12T09:00:00+00:00</published>
  <media:group>
    <media:thumbnail url="https://i.ytimg.com/vi/short123/hqdefault.jpg" />
    <media:description>Shorts</media:description>
  </media:group>
</entry>`;

const VIDEO_ENTRY = `<entry>
  <id>yt:video:video123</id>
  <yt:videoId>video123</yt:videoId>
  <title>Проповед: Вяра</title>
  <link rel="alternate" href="https://www.youtube.com/watch?v=video123" />
  <published>2026-12-11T09:00:00+00:00</published>
  <media:group>
    <media:thumbnail url="https://i.ytimg.com/vi/video123/hqdefault.jpg" />
    <media:description>Описание на проповедта</media:description>
  </media:group>
</entry>`;

describe('parseYouTubeFeed', () => {
  it('maps videos, separates Shorts and live streams, and extracts the next live stream', () => {
    const result = parseYouTubeFeed(buildFeed(`${LIVE_ENTRY}${SHORTS_ENTRY}${VIDEO_ENTRY}`));

    expect(result.videos).toEqual([
      {
        title: 'Проповед: Вяра',
        link: 'https://www.youtube.com/watch?v=video123',
        videoId: 'video123',
        thumbnail: 'https://i.ytimg.com/vi/video123/hqdefault.jpg',
        description: 'Описание на проповедта',
        published: '2026-12-11T09:00:00+00:00',
        channelTitle: 'Църква София "В" - Слатина',
        channelLink: 'https://www.youtube.com/channel/UCJGsHxYVN2cwmA9ds13vmyw',
        channelAvatar: CHANNEL_AVATAR_URL,
      },
    ]);
    expect(result.shorts).toHaveLength(1);
    expect(result.shorts[0]).toMatchObject({
      title: 'Shorts clip',
      link: 'https://www.youtube.com/shorts/short123',
      videoId: 'short123',
    });
    expect(result.nextLiveStream).toEqual({
      title: 'Богослужение НА ЖИВО',
      url: 'https://www.youtube.com/watch?v=live123',
      embedUrl: 'https://www.youtube-nocookie.com/embed/live123',
      videoId: 'live123',
      published: '2026-12-13T09:00:00+00:00',
    });
  });

  it('returns no live stream when the feed has no live entry', () => {
    const result = parseYouTubeFeed(buildFeed(`${SHORTS_ENTRY}${VIDEO_ENTRY}`));

    expect(result.videos).toHaveLength(1);
    expect(result.nextLiveStream).toBeNull();
  });

  it('returns no Shorts when the feed has none', () => {
    const result = parseYouTubeFeed(buildFeed(VIDEO_ENTRY));

    expect(result.shorts).toEqual([]);
  });

  it('throws on malformed XML', () => {
    expect(() => parseYouTubeFeed('<feed><entry>')).toThrow('Failed to parse the YouTube feed XML');
  });

  it('throws on a non-Atom document', () => {
    expect(() => parseYouTubeFeed('<rss version="2.0"></rss>')).toThrow(
      'Unexpected YouTube feed document',
    );
  });
});
