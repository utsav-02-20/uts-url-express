import { describe, expect, it } from 'vitest';
import { detectLinkType } from '../../src/utils/linkType.js';

describe('detectLinkType (server)', () => {
  it('detects common file extensions case-insensitively and ignores query/hash', () => {
    expect(detectLinkType('https://example.com/files/report.pdf')).toBe('pdf');
    expect(detectLinkType('https://example.com/files/REPORT.PDF?download=1#page=2')).toBe('pdf');
    expect(detectLinkType('https://cdn.example.com/pic.webp')).toBe('image');
    expect(detectLinkType('https://cdn.example.com/clip.mp4?token=abc')).toBe('video');
    expect(detectLinkType('https://cdn.example.com/track.mp3')).toBe('audio');
    expect(detectLinkType('https://docs.example.com/notes.docx')).toBe('document');
    expect(detectLinkType('https://docs.example.com/sheet.xlsx')).toBe('document');
    expect(detectLinkType('https://cdn.example.com/bundle.zip')).toBe('archive');
  });

  it('defaults to url for webpages, unknown extensions, trailing slashes, and invalid URLs', () => {
    expect(detectLinkType('https://example.com')).toBe('url');
    expect(detectLinkType('https://example.com/articles/hello-world')).toBe('url');
    expect(detectLinkType('https://example.com/page.html')).toBe('url');
    expect(detectLinkType('https://example.com/file.pdf/')).toBe('url');
    expect(detectLinkType('not a valid url')).toBe('url');
    expect(detectLinkType('')).toBe('url');
  });
});
