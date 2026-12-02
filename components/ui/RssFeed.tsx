'use client';

import { useEffect, useState } from 'react';

import info from '@/misc/info';

export const RSS_PATH = '/rss.xml';
export const RSS_URL = `${info.url}${RSS_PATH}`;

/* The standard orange feed icon, inline so it needs no extra request. */
export const RssIcon = () => (
    <svg
        viewBox="0 0 16 16"
        width="14"
        height="14"
        aria-hidden="true"
        className="shrink-0"
    >
        <rect width="16" height="16" rx="3" fill="#f26522" />
        <circle cx="4.5" cy="11.5" r="1.5" fill="#fff" />
        <path
            d="M3 7.25a5.75 5.75 0 0 1 5.75 5.75M3 3.75A9.25 9.25 0 0 1 12.25 13"
            fill="none"
            stroke="#fff"
            strokeWidth="1.75"
            strokeLinecap="round"
        />
    </svg>
);

/** The `subscribe --rss` output: icon, feed link and a short note. */
export const RssFeedLink = ({ note }: { note?: string }) => (
    <p className="mt-1 flex flex-wrap items-center gap-x-2">
        <a href={RSS_PATH} className="group inline-flex items-center gap-2">
            <RssIcon />
            <span
                className="underline-offset-2 group-hover:underline"
                style={{ color: 'var(--term-blue)' }}
            >
                {RSS_URL.replace(/^https?:\/\//, '')}
            </span>
        </a>
        <span className="ink-faint text-[11px]">
            # {note ?? 'paste into any feed reader'}
        </span>
    </p>
);

/** Shell output for `subscribe --rss`: copies the feed URL, then says so. */
export const SubscribeOutput = () => {
    const [copied, setCopied] = useState<boolean | null>(null);

    useEffect(() => {
        navigator.clipboard
            ?.writeText(RSS_URL)
            .then(() => setCopied(true))
            .catch(() => setCopied(false));
    }, []);

    return (
        <RssFeedLink
            note={
                copied
                    ? 'copied — paste into any feed reader'
                    : 'paste into any feed reader'
            }
        />
    );
};
