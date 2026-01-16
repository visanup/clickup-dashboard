import { useState } from "react";

import PageLayout from "./components/layout/PageLayout";
import CostROI from "./pages/CostROI";
import ExecutionDelivery from "./pages/ExecutionDelivery";
import ExecutivePulse from "./pages/ExecutivePulse";
import Holidays from "./pages/Holidays";
import KnowledgeHub from "./pages/KnowledgeHub";
import Mandays from "./pages/Mandays";
import PortfolioStrategy from "./pages/PortfolioStrategy";
import RiskDependency from "./pages/RiskDependency";

export default function App() {
  const [activePage, setActivePage] = useState("executive");

  const renderPage = () => {
    switch (activePage) {
      case "execution":
        return <ExecutionDelivery />;
      case "mandays":
        return <Mandays />;
      case "cost":
        return <CostROI />;
      case "risk":
        return <RiskDependency />;
      case "portfolio":
        return <PortfolioStrategy />;
      case "knowledge":
        return <KnowledgeHub />;
      case "holidays":
        return <Holidays />;
      case "executive":
      default:
        return <ExecutivePulse />;
    }
  };

  return (
    <PageLayout activeId={activePage} onNavigate={setActivePage}>
      {renderPage()}
    </PageLayout>
  );
}
