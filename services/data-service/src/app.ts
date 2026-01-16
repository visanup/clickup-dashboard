import cors from "cors";
import express from "express";

import { getDashboard } from "./controllers/dashboard.controller";
import dashboardRoutes from "./routes/dashboard.routes";
import holidayRoutes from "./routes/holidays.routes";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/dashboard", getDashboard);
app.use("/dashboards", dashboardRoutes);
app.use("/api/holidays", holidayRoutes);

export default app;
