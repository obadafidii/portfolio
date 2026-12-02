export type BlogStatus = 'done' | 'in-progress' | 'draft';

/** Someone other than the author who worked on a post. */
export interface BlogContributor {
    name: string;
    /** Past-tense verb shown before "by", e.g. "reviewed", "edited", "co-wrote". */
    role: string;
    url?: string;
}

export interface BlogMetadata {
    title: string;
    summary: string;
    publishedOn: string;
    year: string;
    slug: string;
    tags: string[];
    status: BlogStatus;
    series?: string;
    part?: number;
    partCount?: number;
    publishedParts?: number;
    coverImage?: {
        src: string;
        alt: string;
    };
    contributors?: BlogContributor[];
}

export interface BlogSeries extends BlogMetadata {
    parts: string[];
    partCount: number;
    publishedParts: number;
}

export interface Blog {
    metadata: BlogMetadata;
    content: string;
}
