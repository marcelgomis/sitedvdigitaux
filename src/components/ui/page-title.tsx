type PageTitleProps = { title: string; description?: string };

export function PageTitle({ title, description }: PageTitleProps) {
  return (
    <div className="space-y-2">
      <h1 className="text-3xl font-bold tracking-tight text-balance">
        {title}
      </h1>
      {description && (
        <p className="max-w-prose text-ink-muted">{description}</p>
      )}
    </div>
  );
}
