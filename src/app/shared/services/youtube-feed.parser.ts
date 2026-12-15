import type { NextLiveStream } from '../../home/live-stream/next-live-stream.interface';
import type { VideoItem } from '../interfaces/video-item.interface';

const LIVE_STREAM_TITLE_MARKER = 'на живо';
const SHORTS_LINK_MARKER = '/shorts/';
const YOUTUBE_EMBED_URL = 'https://www.youtube-nocookie.com/embed/';
const YOUTUBE_VIDEO_ID_PREFIX = 'yt:video:';

// The channel Atom feed has no channel avatar, so it is pinned here.
export const CHANNEL_AVATAR_URL =
  'https://yt3.googleusercontent.com/ujTpn4mA5nxmE2RSrnq7SOUmwvhdSA8MsfRxu3InCX684-V-Dz3057yjssgYYC8fiUOFMUJ8=s80-c-k-c0x00ffffff-no-rj';

/**
 * YouTube feed split by entry type: `videos` are standard landscape videos
 * (no live streams or Shorts), `shorts` are vertical Shorts.
 */
export interface YouTubeFeed {
  videos: VideoItem[];
  shorts: VideoItem[];
  nextLiveStream: NextLiveStream | null;
}

interface YouTubeFeedEntry {
  title: string;
  link: string;
  videoId: string;
  thumbnail: string;
  description: string;
  published: string;
}

interface ParsedYouTubeFeed {
  channelTitle: string;
  channelLink: string;
  entries: YouTubeFeedEntry[];
}

function childElements(parent: Element | null, localName: string): Element[] {
  if (!parent) {
    return [];
  }

  return Array.from(parent.children).filter((child) => child.localName === localName);
}

function firstChild(parent: Element | null, localName: string): Element | null {
  return childElements(parent, localName)[0] ?? null;
}

function childText(parent: Element | null, localName: string): string {
  return firstChild(parent, localName)?.textContent?.trim() ?? '';
}

function hasParserError(document: Document): boolean {
  if (document.documentElement?.localName === 'parsererror') {
    return true;
  }

  return Array.from(document.getElementsByTagName('*')).some(
    (element) => element.localName === 'parsererror',
  );
}

function entryLink(entry: Element): string {
  const links = childElements(entry, 'link');
  const alternate = links.find(
    (link) => link.getAttribute('rel') === 'alternate' && link.getAttribute('href'),
  );
  const link = alternate ?? links.find((candidate) => candidate.getAttribute('href'));

  return link?.getAttribute('href')?.trim() ?? '';
}

function entryVideoId(entry: Element): string {
  const videoId = childText(entry, 'videoId');
  if (videoId) {
    return videoId;
  }

  const id = childText(entry, 'id');
  if (!id.startsWith(YOUTUBE_VIDEO_ID_PREFIX)) {
    return '';
  }

  return id.slice(YOUTUBE_VIDEO_ID_PREFIX.length);
}

function parseEntry(entry: Element): YouTubeFeedEntry {
  const mediaGroup = firstChild(entry, 'group');

  return {
    title: childText(entry, 'title'),
    link: entryLink(entry),
    videoId: entryVideoId(entry),
    thumbnail: firstChild(mediaGroup, 'thumbnail')?.getAttribute('url') ?? '',
    description: childText(mediaGroup, 'description'),
    published: childText(entry, 'published'),
  };
}

function parseXml(xml: string): ParsedYouTubeFeed {
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  if (hasParserError(document)) {
    throw new Error('Failed to parse the YouTube feed XML');
  }

  const feed = document.documentElement;
  if (!feed || feed.localName !== 'feed') {
    throw new Error('Unexpected YouTube feed document');
  }

  const author = firstChild(feed, 'author');

  return {
    channelTitle: childText(author, 'name'),
    channelLink: childText(author, 'uri'),
    entries: childElements(feed, 'entry').map(parseEntry),
  };
}

function isLiveStreamEntry(entry: YouTubeFeedEntry): boolean {
  return entry.title.toLowerCase().includes(LIVE_STREAM_TITLE_MARKER);
}

function isShortEntry(entry: YouTubeFeedEntry): boolean {
  return entry.link.includes(SHORTS_LINK_MARKER);
}

function isVideoEntry(entry: YouTubeFeedEntry): boolean {
  return !isLiveStreamEntry(entry) && !isShortEntry(entry);
}

function toVideoItem(entry: YouTubeFeedEntry, feed: ParsedYouTubeFeed): VideoItem {
  return {
    title: entry.title,
    link: entry.link,
    videoId: entry.videoId,
    thumbnail: entry.thumbnail,
    description: entry.description,
    published: entry.published,
    channelTitle: feed.channelTitle,
    channelLink: feed.channelLink,
    channelAvatar: CHANNEL_AVATAR_URL,
  };
}

function toNextLiveStream(entry: YouTubeFeedEntry): NextLiveStream {
  return {
    title: entry.title,
    url: entry.link,
    embedUrl: `${YOUTUBE_EMBED_URL}${entry.videoId}`,
    videoId: entry.videoId,
    published: entry.published,
  };
}

export function parseYouTubeFeed(xml: string): YouTubeFeed {
  const feed = parseXml(xml);
  const liveEntry = feed.entries.find(isLiveStreamEntry);

  return {
    videos: feed.entries.filter(isVideoEntry).map((entry) => toVideoItem(entry, feed)),
    shorts: feed.entries.filter(isShortEntry).map((entry) => toVideoItem(entry, feed)),
    nextLiveStream: liveEntry ? toNextLiveStream(liveEntry) : null,
  };
}
