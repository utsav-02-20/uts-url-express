const EXTENSION_MAP = new Map([
  ['pdf', 'pdf'],
  ['png', 'image'],
  ['jpg', 'image'],
  ['jpeg', 'image'],
  ['webp', 'image'],
  ['gif', 'image'],
  ['svg', 'image'],
  ['bmp', 'image'],
  ['ico', 'image'],
  ['avif', 'image'],
  ['mp4', 'video'],
  ['webm', 'video'],
  ['mov', 'video'],
  ['mkv', 'video'],
  ['avi', 'video'],
  ['m4v', 'video'],
  ['mp3', 'audio'],
  ['wav', 'audio'],
  ['ogg', 'audio'],
  ['flac', 'audio'],
  ['m4a', 'audio'],
  ['aac', 'audio'],
  ['doc', 'document'],
  ['docx', 'document'],
  ['ppt', 'document'],
  ['pptx', 'document'],
  ['xls', 'document'],
  ['xlsx', 'document'],
  ['csv', 'document'],
  ['txt', 'document'],
  ['rtf', 'document'],
  ['odt', 'document'],
  ['ods', 'document'],
  ['odp', 'document'],
  ['zip', 'archive'],
  ['rar', 'archive'],
  ['7z', 'archive'],
  ['tar', 'archive'],
  ['gz', 'archive'],
  ['bz2', 'archive'],
]);

const LINK_TYPE_LABELS = {
  url: 'URL',
  pdf: 'PDF',
  image: 'Image',
  video: 'Video',
  audio: 'Audio',
  document: 'Doc',
  archive: 'Archive',
};

export function detectLinkType(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return 'url';

  let pathname;
  try {
    pathname = new URL(rawUrl.trim()).pathname;
  } catch {
    return 'url';
  }

  const lastSegment = pathname.split('/').pop() ?? '';
  const dotIndex = lastSegment.lastIndexOf('.');
  if (dotIndex <= 0 || dotIndex === lastSegment.length - 1) return 'url';

  const ext = lastSegment.slice(dotIndex + 1).toLowerCase();
  return EXTENSION_MAP.get(ext) ?? 'url';
}

export function getLinkTypeLabel(type) {
  return LINK_TYPE_LABELS[type] ?? LINK_TYPE_LABELS.url;
}
