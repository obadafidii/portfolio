import info from '@/misc/info';
import type { BlogContributor } from '@/types/blog.type';

const Person = ({ name, url }: { name: string; url?: string }) =>
    url ? (
        <a
            href={url}
            target={url.startsWith('mailto:') ? undefined : '_blank'}
            rel="noopener noreferrer"
            className="ink-link"
        >
            {name}
        </a>
    ) : (
        <span style={{ color: 'var(--paper-ink)' }}>{name}</span>
    );

/** "A", "A and B", "A, B and C" */
const People = ({ people }: { people: BlogContributor[] }) => (
    <>
        {people.map((person, index) => (
            <span key={`${person.name}-${index}`}>
                {index === 0
                    ? ''
                    : index === people.length - 1
                      ? ' and '
                      : ', '}
                <Person name={person.name} url={person.url} />
            </span>
        ))}
    </>
);

/**
 * Credit line for posts written with other people:
 * "written by David Dada · reviewed by A and B · edited by C".
 * Renders nothing for posts without contributors.
 */
export function PostCredits({
    contributors,
}: {
    contributors?: BlogContributor[];
}) {
    if (!contributors?.length) return null;

    // Group by role, keeping the order roles first appear in.
    const byRole = new Map<string, BlogContributor[]>();
    for (const person of contributors) {
        const role = person.role.trim();
        byRole.set(role, [...(byRole.get(role) ?? []), person]);
    }

    return (
        <p className="ink-faint basis-full text-[12px]">
            written by <Person name={info.name} url={info.url} />
            {[...byRole].map(([role, people]) => (
                <span key={role}>
                    {' · '}
                    {role} by <People people={people} />
                </span>
            ))}
        </p>
    );
}
