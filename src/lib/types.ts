export type Category = "entertainment" | "news" | "sports" | "academics" | "finance" | "futo-gist" | (string & {});

export type CommentMode = "open" | "locked" | "off";

export type Comment = {
  id: string;
  postId?: string;
  parentId?: string | null;
  authorName: string;
  body: string;
  createdAt: string;
  status: "visible" | "pending" | "approved" | "hidden";
  mine?: boolean;
  replies?: Comment[];
};

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string[];
  category: Category;
  coverImage: string;
  gallery: { url: string; alt: string }[];
  tags: string[];
  author: string;
  readTimeMin: number;
  views: number;
  likes: number;
  commentCount?: number;
  publishedAt: string;
  updatedAt?: string;
  trendingScore?: number;
  comments: Comment[];
  status?: "draft" | "published";
  commentMode?: CommentMode;
  pinnedHero?: boolean;
};

export type Subscriber = {
  email: string;
  createdAt: string;
};
