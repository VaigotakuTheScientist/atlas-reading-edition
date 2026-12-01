import media from '@/data/published-media.json';

interface ChapterMedia {
  pdf?: string;
  audio?: string;
  sections: Record<string, string>;
}

interface FigureMedia {
  url: string;
  width: number;
  height: number;
}

const chapters: Record<string, ChapterMedia> = media.chapters;
const figures: Record<string, FigureMedia> = media.figures;

export const publishedChapterMedia = (chapter: number) => chapters[chapter];
export const publishedFigure = (assetPath: string) => {
  const asset = /^\/assets\/uc\/([a-f0-9]{64})\./.exec(assetPath)?.[1];
  return asset ? figures[asset] : undefined;
};
