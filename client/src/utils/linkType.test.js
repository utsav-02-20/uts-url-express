import { describe, expect, it } from 'vitest';
import { detectLinkType, getLinkTypeLabel } from './linkType.js';

describe('linkType utils (client)', () => {
  it('detects link types for live preview', () => {
    expect(detectLinkType('https://example.com/guide.pdf?ref=1')).toBe('pdf');
    expect(detectLinkType('https://example.com/photo.png')).toBe('image');
    expect(detectLinkType('https://example.com/demo.webm')).toBe('video');
    expect(detectLinkType('https://example.com/slides.pptx')).toBe('document');
    expect(detectLinkType('https://example.com/archive.tar')).toBe('archive');
    expect(detectLinkType('https://example.com/about')).toBe('url');
  });

  it('returns friendly badge labels with fallback', () => {
    expect(getLinkTypeLabel('pdf')).toBe('PDF');
    expect(getLinkTypeLabel('document')).toBe('Doc');
    expect(getLinkTypeLabel('image')).toBe('Image');
    expect(getLinkTypeLabel('unknown')).toBe('URL');
  });
});
