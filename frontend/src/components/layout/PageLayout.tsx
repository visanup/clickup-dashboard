import type { Dispatch, ReactNode, SetStateAction } from "react";

import Sidebar from "./Sidebar";

type PageLayoutProps = {
  activeId: string;
  onNavigate: Dispatch<SetStateAction<string>>;
  children: ReactNode;
};

export default function PageLayout({ activeId, onNavigate, children }: PageLayoutProps) {
  return (
    <div className="app-shell">
      <Sidebar activeId={activeId} onNavigate={onNavigate} />
      <div className="page">{children}</div>
    </div>
  );
}
