import BlogListingJsonLd from "@/components/blogs/BlogListingJsonLd";
import BlogsPageClient from "./BlogsPageClient";
import { metadata } from "./metadata";
import { getBlogIndexData } from "@/lib/blog-server";

export { metadata };

/** Skip build-time prerender (Vercel 60s limit). Listing data is still cached for 120s. */
export const dynamic = "force-dynamic";

export default async function BlogsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const requestedPage = Number((await searchParams).page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const { posts, sidebarAds, trending, columnPosts, listingTruncated } = await getBlogIndexData(page);
  return (
    <div className="pt-28 md:pt-32 min-h-[100dvh] w-full max-w-[100vw] overflow-x-hidden bg-transparent">
      <BlogListingJsonLd posts={posts} />
      <div className="w-full px-4 sm:px-3 md:px-5 lg:px-6 xl:px-8 2xl:px-10 mb-5 sm:mb-6">
        <h1 className="text-[clamp(1.35rem,2vw,1.75rem)] font-inter font-normal text-gray-900 md:text-3xl">Blogs &amp; News</h1>
        <p className="mt-2 text-sm text-gray-600">Agency updates and reporting on events, marketing, business, technology and education in Kenya.</p>
      </div>
      <BlogsPageClient
        initialPosts={posts}
        initialSidebarAds={sidebarAds}
        initialTrending={trending}
        initialColumnPosts={columnPosts}
        page={page}
        listingTruncated={listingTruncated}
      />
    </div>
  );
}
