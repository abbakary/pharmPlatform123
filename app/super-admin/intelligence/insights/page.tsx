"use client";

import { useEffect, useState } from "react";
import { 
  Brain, 
  Sparkles, 
  TrendingUp, 
  AlertTriangle, 
  ArrowRight,
  Loader2,
  RefreshCcw,
  Building2,
  CheckCircle2
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { fetchPlatformInsights, type PlatformInsight } from "@/lib/platform-api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function InsightsHubPage() {
  const [insights, setInsights] = useState<PlatformInsight[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadInsights();
  }, []);

  const loadInsights = async () => {
    try {
      setLoading(true);
      const data = await fetchPlatformInsights();
      setInsights(data);
    } catch (err) {
      toast.error("Failed to load platform insights");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
      </div>
    );
  }

  const highPriority = insights.filter(i => i.priority === "high");
  const mediumPriority = insights.filter(i => i.priority === "medium");

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            <Brain className="h-8 w-8 text-blue-600" />
            Platform Insights Hub
          </h1>
          <p className="text-muted-foreground mt-1">
            AI-driven proactive recommendations across all pharmacy tenants.
          </p>
        </div>
        <Button variant="outline" onClick={loadInsights}>
          <RefreshCcw className="h-4 w-4 mr-2" />
          Refresh AI Agent
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 bg-blue-600 text-white">
          <div className="flex items-center gap-3 mb-4">
            <Sparkles className="h-6 w-6 text-blue-200" />
            <h3 className="font-bold">AI Agent Status</h3>
          </div>
          <p className="text-3xl font-black">Active</p>
          <p className="text-blue-100 text-sm mt-2 font-medium flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3" />
            Analyzing {insights.length} signals
          </p>
        </Card>

        <Card className="p-6 border-l-4 border-l-red-500">
          <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Critical Alerts</p>
          <h2 className="text-3xl font-bold text-red-900 mt-1">{highPriority.length}</h2>
          <p className="text-xs text-muted-foreground mt-2">Require immediate tenant attention</p>
        </Card>

        <Card className="p-6 border-l-4 border-l-orange-500">
          <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Growth Trends</p>
          <h2 className="text-3xl font-bold text-orange-900 mt-1">{mediumPriority.length}</h2>
          <p className="text-xs text-muted-foreground mt-2">Optimization opportunities detected</p>
        </Card>
      </div>

      <div className="space-y-6">
        <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-blue-600" />
          Proactive Recommendations
        </h3>

        <div className="grid grid-cols-1 gap-4">
          {insights.map((insight, idx) => (
            <Card key={idx} className="p-6 hover:shadow-md transition-shadow group">
              <div className="flex items-start justify-between gap-4">
                <div className="flex gap-4">
                  <div className={cn(
                    "p-3 rounded-xl shrink-0",
                    insight.priority === "high" ? "bg-red-100 text-red-600" : 
                    insight.priority === "medium" ? "bg-orange-100 text-orange-600" : "bg-blue-100 text-blue-600"
                  )}>
                    {insight.type === "stock_alert" ? <AlertTriangle className="h-6 w-6" /> : 
                     insight.type === "trend" ? <TrendingUp className="h-6 w-6" /> : <Brain className="h-6 w-6" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant={insight.priority === "high" ? "destructive" : "secondary"}>
                        {insight.priority.toUpperCase()}
                      </Badge>
                      <span className="text-sm font-bold text-blue-900 flex items-center gap-1">
                        <Building2 className="h-3 w-3" />
                        {insight.pharmacy_name}
                      </span>
                    </div>
                    <p className="text-foreground font-medium text-lg leading-snug">
                      {insight.message}
                    </p>
                  </div>
                </div>
                <Button className="shrink-0 bg-blue-600 hover:bg-blue-700 opacity-0 group-hover:opacity-100 transition-opacity">
                  {insight.action}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}

          {insights.length === 0 && (
            <div className="text-center py-20 bg-muted/30 rounded-3xl border-2 border-dashed">
              <Brain className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-20" />
              <p className="text-muted-foreground font-medium">No insights generated yet. Refresh to trigger analysis.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
