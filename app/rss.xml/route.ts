// RSS 2.0 feed of published posts, served at /rss.xml.
import { getReadablePosts } from '@/lib/blogs';
import info from '@/misc/info';

export const dynamic = 'force-static';

const escapeXml = (value: string) =>
    value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

const FEED_DESCRIPTION =
    'Notes on how systems work: databases, logs, consensus, CPU pipelining, concurrency and compilers.';

export function GET() {
    const posts = getReadablePosts();
    const feedUrl = `${info.url}/rss.xml`;
    const lastBuild = posts[0] ? new Date(posts[0].publishedOn) : new Date();

    const items = posts
        .map(post => {
            const url = `${info.url}/blog/${post.slug}`;
            const categories = post.tags
                .map(tag => `      <category>${escapeXml(tag)}</category>`)
                .join('\n');
            return [
                '    <item>',
                `      <title>${escapeXml(post.title)}</title>`,
                `      <link>${url}</link>`,
                `      <guid isPermaLink="true">${url}</guid>`,
                `      <pubDate>${new Date(post.publishedOn).toUTCString()}</pubDate>`,
                `      <description>${escapeXml(post.summary)}</description>`,
                categories,
                '    </item>',
            ]
                .filter(Boolean)
                .join('\n');
        })
        .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${info.name} · Writing`)}</title>
    <link>${info.url}/blog</link>
    <description>${escapeXml(FEED_DESCRIPTION)}</description>
    <language>en-us</language>
    <lastBuildDate>${lastBuild.toUTCString()}</lastBuildDate>
    <atom:link href="${feedUrl}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

    return new Response(xml, {
        headers: {
            'Content-Type': 'application/rss+xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
    });
}
