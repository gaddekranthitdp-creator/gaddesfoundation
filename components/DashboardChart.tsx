"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export default function DashboardChart({
  data,
}: {
  data: Array<{ name: string; distributed: number }>;
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, left: -16, bottom: 24 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#EADFCB" />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: "#6B5E57" }}
            angle={-20}
            textAnchor="end"
            interval={0}
          />
          <YAxis tick={{ fontSize: 11, fill: "#6B5E57" }} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#ffffff",
              border: "1px solid #EADFCB",
              borderRadius: "8px",
              fontSize: "12px",
              color: "#1F1410",
            }}
          />
          <Bar dataKey="distributed" fill="#B3261E" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
