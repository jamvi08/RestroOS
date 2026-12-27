import * as React from "react";
import { cn } from "@/lib/utils";

/** Big page title, with the range tabs and main button beside it. */
export function PageHeader({
  over,
  title,
  description,
  actions,
}: {
  /** Small line above: today's date */
  over?: React.ReactNode;
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
      <div className="min-w-0 space-y-1.5">
        {over && <p className="text-[15px] text-muted-foreground">{over}</p>}
        <h1 className="title break-words text-foreground">{title}</h1>
        {description && <p className="max-w-2xl text-[15px] text-[#55575e] md:text-base">{description}</p>}
      </div>
      {actions && <div className="flex max-w-full flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}

/** White rounded card with a heading. The basic building block of every page. */
export function Panel({
  title,
  sub,
  action,
  className,
  bodyClassName,
  children,
  ...props
}: Omit<React.ComponentProps<"section">, "title"> & {
  title?: React.ReactNode;
  sub?: React.ReactNode;
  action?: React.ReactNode;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("min-w-0 rounded-[22px] border border-white/70 bg-card p-4 shadow-panel md:rounded-2xl md:p-6", className)} {...props}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0 space-y-0.5">
            {title && <h2 className="text-lg leading-snug font-semibold tracking-[-0.015em] text-foreground md:text-xl">{title}</h2>}
            {sub && <p className="text-sm text-muted-foreground">{sub}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

/** Heading between groups of cards, with a small label at the far end. */
export function SectionTitle({ title, note }: { title: string; note?: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">{title}</h2>
      {note && <p className="eyebrow text-muted-foreground">{note}</p>}
    </div>
  );
}

/** Plain number card, for counts that don't need a coloured tile. */
export function StatCard({ label, value, hint, className }: { label: string; value: React.ReactNode; hint?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1 rounded-[20px] border border-white/70 bg-card p-4 shadow-panel md:p-5", className)}>
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <span className="text-2xl font-semibold tracking-[-0.03em] text-foreground md:text-[28px]">{value}</span>
      {hint && <span className="text-sm text-muted-foreground">{hint}</span>}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border-[1.5px] border-dashed border-input bg-card/60 px-6 py-14 text-center">
      <span className="mb-4 inline-flex size-14 items-center justify-center rounded-xl bg-primary-soft text-primary">
        <Icon className="size-6" />
      </span>
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {description && <p className="mt-1 max-w-sm text-[15px] text-muted-foreground">{description}</p>}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}

/** Column heading in a table */
export const TH = ({ className, ...props }: React.ComponentProps<"th">) => (
  <th className={cn("eyebrow px-3 py-2.5 text-left font-medium whitespace-nowrap text-muted-foreground first:pl-0 last:pr-0", className)} {...props} />
);
