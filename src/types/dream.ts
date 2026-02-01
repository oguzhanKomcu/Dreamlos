export interface Comment {
  id: string;
  dreamId: string;
  authorId?: string;
  authorName?: string;
  text: string;
  createdAt: string;
}

export interface Dream {
  id: string;
  title: string;
  content: string;
  category: string;
  createdAt: string;
  interpretation?: string;
  symbols?: string[];
  emotions?: string[];
  userId?: string;
  active?: boolean;
  isPublic?: boolean;
  isAnonymous?: boolean;
  authorUsername?: string;
  authorAvatarUrl?: string;
  commentsCount?: number;
}

export interface DreamFormData {
  title: string;
  content: string;
  category: string;
  isPublic?: boolean;
  isAnonymous?: boolean;
}

export interface InterpretationResponse {
  interpretation: string;
  symbols: string[];
  emotions: string[];
  themes?: string[];
}