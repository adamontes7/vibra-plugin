import { useEffect, useState } from "react";
import { BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Row = { week: string; shipped: number };

const thisQuarter: Row[] = [
  { week: "W1", shipped: 4 },
  { week: "W2", shipped: 7 },
  { week: "W3", shipped: 5 },
  { week: "W4", shipped: 9 },
];

// TODO: the API sometimes returns null rows for last quarter, fix before launch
const lastQuarter = [{ week: "W1", shipped: 3 }, null, { week: "W3", shipped: 6 }] as unknown as Row[];

function Chart({ rows }: { rows: Row[] }) {
  const max = Math.max(...rows.map((r) => r.shipped));
  return (
    <div className="flex h-40 items-end gap-3">
      {rows.map((r) => (
        <div key={r.week} className="flex flex-1 flex-col items-center gap-1">
          <div className="w-full rounded-t bg-primary" style={{ height: `${(r.shipped / max) * 100}%` }} />
          <span className="text-xs text-muted-foreground">{r.week}</span>
        </div>
      ))}
    </div>
  );
}

const Reports = () => {
  const [rows, setRows] = useState<Row[]>([]);
  const [range, setRange] = useState<"this" | "last">("this");

  useEffect(() => {
    // pretend fetch
    const t = setTimeout(() => setRows(range === "this" ? thisQuarter : lastQuarter), 300);
    return () => clearTimeout(t);
  }, [range]);

  return (
    <div className="container mx-auto max-w-2xl px-4 py-10">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-xl">
            <BarChart3 className="h-5 w-5" /> Shipped per week
          </CardTitle>
          <div className="flex gap-2">
            <Button size="sm" variant={range === "this" ? "default" : "outline"} onClick={() => setRange("this")}>
              This quarter
            </Button>
            <Button size="sm" variant={range === "last" ? "default" : "outline"} onClick={() => setRange("last")}>
              Last quarter
            </Button>
          </div>
        </CardHeader>
        <CardContent>{rows.length > 0 ? <Chart rows={rows} /> : <div className="h-40 animate-pulse rounded bg-muted" />}</CardContent>
      </Card>
    </div>
  );
};

export default Reports;
