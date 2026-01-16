import type { ReactNode } from "react";

type TopbarProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  meta?: ReactNode;
};

export default function Topbar({ eyebrow = "ClickUp Pulseboard", title, description, meta }: TopbarProps) {
  return (
    <header className="hero">
      <div>
        <div className="hero-eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        {description ? <p>{description}</p> : null}
      </div>
      {meta ? <div className="hero-meta">{meta}</div> : null}
    </header>
  );
}
