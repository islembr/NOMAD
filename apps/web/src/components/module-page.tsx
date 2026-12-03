import type { ReactNode } from "react";
export function ModulePage({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <>
      <header>
        <span>Field operations</span>
        <b>/</b>
        {title}
      </header>
      <div className="content">
        <h1>{title}</h1>
        <p className="intro">{description}</p>
        {children ?? (
          <section className="empty">
            <span className="tag">Placeholder</span>
            <h2>{title} workspace</h2>
            <p>This module is reserved for the expedition team.</p>
          </section>
        )}
      </div>
    </>
  );
}
