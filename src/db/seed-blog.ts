import type { BlogPostRecord } from "@/types/domain";
import { INITIAL_BLOG_POSTS_FR } from "./seed-blog-fr";
import { INITIAL_BLOG_POSTS_EN } from "./seed-blog-en";

export const INITIAL_BLOG_POSTS: BlogPostRecord[] = [
  ...INITIAL_BLOG_POSTS_FR,
  ...INITIAL_BLOG_POSTS_EN,
];
