export interface Service {
  id: string;
  category: string;
  title: string;
  description: string;
  checks: string[];
  warranty: string;
  image?: string;
  badge?: string;
}

export interface BlogArticle {
  id: string;
  category: string;
  title: string;
  description: string;
  image: string | null;
  alt: string;
  author: string;
  duration: number;
}

export type PreviewType = 'booking' | 'tracking' | 'warranty';
