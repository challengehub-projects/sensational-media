export type Category = "entertainment" | "futo-gist" | "news" | "sports" | "academics" | "finance";

export type CommentMode = "open" | "locked" | "off";

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string[];
  category: Category;
  status: "published" | "draft";
  commentMode: CommentMode;
  pinnedHero: boolean;
  coverImage: string;
  gallery: { url: string; alt: string }[];
  tags: string[];
  readTimeMin: number;
  author: string;
  publishedAt: string;
  views: number;
  likes: number;
  commentCount?: number;
  comments: Comment[];
};

export type Comment = {
  id: string;
  parentId?: string | null;
  authorName: string;
  body: string;
  createdAt: string;
  status: "approved" | "pending";
  mine?: boolean;
  replies?: Comment[];
};
