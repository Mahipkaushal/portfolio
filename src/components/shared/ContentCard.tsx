/**
 * Content card built from shadcn Card parts.
 *
 * When `href` is set the whole card is clickable via a stretched link on the
 * heading: the link's accessible name is just the title, and keyboard users get
 * a single tab stop. Avoid other interactive elements inside a linked card;
 * they would sit underneath the stretched link.
 *
 * From Astro, pass the body as children and the optional `meta` and `footer`
 * as named slots (`slot="meta"`, `slot="footer"`). Rendered without a
 * `client:*` directive, it is static HTML with no JavaScript.
 */
import type { ReactNode } from 'react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const HEADING_TAGS = { 2: 'h2', 3: 'h3', 4: 'h4' } as const;

export interface ContentCardProps {
  title: string;
  href?: string | undefined;
  headingLevel?: keyof typeof HEADING_TAGS | undefined;
  meta?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
  className?: string | undefined;
}

export function ContentCard({
  title,
  href,
  headingLevel = 3,
  meta,
  footer,
  children,
  className,
}: ContentCardProps) {
  const Heading = HEADING_TAGS[headingLevel];
  const linked = href !== undefined;

  return (
    <Card
      className={cn(
        'relative gap-3 rounded-xl py-6 text-base ring-border',
        linked &&
          'transition-[box-shadow,translate] duration-200 ease-standard hover:ring-primary has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-3 has-[a:focus-visible]:outline-ring motion-safe:hover:-translate-y-0.5',
        className,
      )}
    >
      <CardHeader className="gap-2 px-6">
        {meta !== undefined && (
          <div className="font-mono text-sm text-muted-foreground">{meta}</div>
        )}
        <CardTitle>
          <Heading className="font-heading text-xl font-semibold">
            {linked ? (
              <a
                href={href}
                className="text-foreground no-underline after:absolute after:inset-0 after:rounded-[inherit] after:content-[''] hover:text-primary-strong focus-visible:outline-none"
              >
                {title}
              </a>
            ) : (
              title
            )}
          </Heading>
        </CardTitle>
      </CardHeader>
      {children !== undefined && (
        <CardContent className="px-6 text-muted-foreground">{children}</CardContent>
      )}
      {footer !== undefined && (
        <CardFooter className="mt-auto flex-wrap gap-2 border-0 bg-transparent px-6 pt-1 pb-6">
          {footer}
        </CardFooter>
      )}
    </Card>
  );
}
