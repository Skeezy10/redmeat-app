'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAlerts } from '@/hooks/useAlerts';
import { formatRelativeTime, formatRegion, formatCategory } from '@/lib/utils';
import { Alert, AlertSeverity, AlertType } from '@/lib/types';
import { 
  Bell, 
  AlertTriangle, 
  TrendingUp, 
  RefreshCw, 
  Check,
  ArrowRight,
  Clock,
  Zap,
  Target,
  Info,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';

// Alert type icons and labels
const alertTypeConfig: Record<AlertType, { icon: React.ReactNode; label: string; description: string }> = {
  divergence: { 
    icon: <TrendingUp className="h-5 w-5" />, 
    label: 'Price Divergence',
    description: 'Grid and saleyard prices have moved apart unusually'
  },
  sudden_move: { 
    icon: <Zap className="h-5 w-5" />, 
    label: 'Sudden Move',
    description: 'Large price change in a short period'
  },
  regime_shift: { 
    icon: <RefreshCw className="h-5 w-5" />, 
    label: 'Market Shift',
    description: 'The dominant market driver has changed'
  },
  data_stale: { 
    icon: <Clock className="h-5 w-5" />, 
    label: 'Stale Data',
    description: 'Data has not been updated recently'
  },
  opportunity: { 
    icon: <Target className="h-5 w-5" />, 
    label: 'Opportunity',
    description: 'Potential buying opportunity detected'
  },
};

const severityConfig: Record<AlertSeverity, { label: string; color: string; bgColor: string; borderColor: string }> = {
  critical: { 
    label: 'CRITICAL', 
    color: 'text-red-700', 
    bgColor: 'bg-red-50',
    borderColor: 'border-l-red-500'
  },
  warning: { 
    label: 'WARNING', 
    color: 'text-amber-700', 
    bgColor: 'bg-amber-50',
    borderColor: 'border-l-amber-500'
  },
  info: { 
    label: 'INFO', 
    color: 'text-blue-700', 
    bgColor: 'bg-blue-50',
    borderColor: 'border-l-blue-500'
  },
};

export default function AlertsPage() {
  const { alerts, acknowledgeAlert, isLoading, refresh } = useAlerts();
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  // Filters
  const [severityFilter, setSeverityFilter] = useState<AlertSeverity | 'all'>('all');
  const [showAcknowledged, setShowAcknowledged] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refresh();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  // Filter alerts
  const filteredAlerts = alerts.filter(alert => {
    if (severityFilter !== 'all' && alert.severity !== severityFilter) return false;
    if (!showAcknowledged && alert.acknowledged) return false;
    return true;
  });

  // Count by severity
  const criticalCount = alerts.filter(a => a.severity === 'critical' && !a.acknowledged).length;
  const warningCount = alerts.filter(a => a.severity === 'warning' && !a.acknowledged).length;
  const infoCount = alerts.filter(a => a.severity === 'info' && !a.acknowledged).length;
  const totalActive = criticalCount + warningCount + infoCount;

  if (isLoading && alerts.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Demo Banner */}
      <div className="bg-amber-50 border-b border-amber-200 px-4 py-2">
        <div className="max-w-4xl mx-auto flex items-center gap-2 text-amber-800 text-sm">
          <Info className="h-4 w-4" />
          <span><strong>Demo Mode</strong> — Alerts are based on simulated market data.</span>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <Bell className="h-8 w-8" />
              Alerts
            </h1>
            <p className="text-gray-600 mt-1">
              Market signals that may need your attention
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Summary badges */}
            {criticalCount > 0 && (
              <Badge variant="destructive" className="text-sm px-3 py-1">
                {criticalCount} Critical
              </Badge>
            )}
            {warningCount > 0 && (
              <Badge variant="warning" className="text-sm px-3 py-1">
                {warningCount} Warning
              </Badge>
            )}
            {totalActive === 0 && (
              <Badge variant="success" className="text-sm px-3 py-1">
                All Clear
              </Badge>
            )}
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap gap-4 items-center">
              <span className="text-sm font-medium text-gray-700">Show:</span>
              
              <Select value={severityFilter} onValueChange={(v) => setSeverityFilter(v as AlertSeverity | 'all')}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Severity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severities</SelectItem>
                  <SelectItem value="critical">Critical Only</SelectItem>
                  <SelectItem value="warning">Warnings Only</SelectItem>
                  <SelectItem value="info">Info Only</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant={showAcknowledged ? 'default' : 'outline'}
                size="sm"
                onClick={() => setShowAcknowledged(!showAcknowledged)}
              >
                {showAcknowledged ? 'Showing All' : 'Show Acknowledged'}
              </Button>

              <Button onClick={handleRefresh} variant="outline" size="sm" disabled={isRefreshing} className="ml-auto">
                <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Alert List */}
        <div className="space-y-4">
          {filteredAlerts.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Check className="h-16 w-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900">All Clear</h3>
                <p className="text-gray-600 mt-2 max-w-md mx-auto">
                  No alerts matching your filters. Markets are behaving normally 
                  and no unusual patterns have been detected.
                </p>
                <Link href="/" className="inline-block mt-4 text-blue-600 hover:underline">
                  ← Back to Dashboard
                </Link>
              </CardContent>
            </Card>
          ) : (
            filteredAlerts.map(alert => (
              <AlertCard 
                key={alert.id} 
                alert={alert} 
                onAcknowledge={() => acknowledgeAlert(alert.id)}
              />
            ))
          )}
        </div>

        {/* Help Section */}
        <Card>
          <CardContent className="pt-6">
            <h3 className="font-semibold text-gray-900 mb-3">Understanding Alerts</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-medium text-red-700">Critical</p>
                <p className="text-gray-600">Requires immediate attention. May affect today&apos;s procurement decisions.</p>
              </div>
              <div>
                <p className="font-medium text-amber-700">Warning</p>
                <p className="text-gray-600">Worth monitoring. May require action in the next few days.</p>
              </div>
              <div>
                <p className="font-medium text-blue-700">Info</p>
                <p className="text-gray-600">For your awareness. No immediate action required.</p>
              </div>
              <div>
                <p className="font-medium text-gray-700">Acknowledged</p>
                <p className="text-gray-600">You&apos;ve seen this alert. It won&apos;t appear in the active list.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Navigation */}
        <div className="flex justify-between items-center text-sm">
          <Link href="/" className="text-blue-600 hover:underline flex items-center gap-1">
            ← Back to Dashboard
          </Link>
          <Link href="/scanner" className="text-blue-600 hover:underline flex items-center gap-1">
            View Channel Scanner <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

// ===== ALERT CARD COMPONENT =====

function AlertCard({ 
  alert, 
  onAcknowledge 
}: { 
  alert: Alert; 
  onAcknowledge: () => void;
}) {
  const [expanded, setExpanded] = useState(!alert.acknowledged);
  
  const typeConfig = alertTypeConfig[alert.type];
  const severity = severityConfig[alert.severity];
  
  // Generate "Why this triggered" explanation
  const getWhyTriggered = (): string => {
    switch (alert.type) {
      case 'divergence':
        return `The difference between grid and saleyard prices exceeded the normal range. This usually indicates one channel is mispriced or market conditions are shifting.`;
      case 'sudden_move':
        return `Prices moved more than ${alert.threshold || 5}% in a short period. This is unusual and may indicate supply disruption, demand spike, or market news.`;
      case 'regime_shift':
        return `The primary driver of market prices has changed. The market is now responding to different forces than before.`;
      case 'data_stale':
        return `No new data has been received for more than ${alert.threshold || 24} hours. Prices shown may not reflect current market conditions.`;
      case 'opportunity':
        return `One channel is offering prices significantly below grid. This may be a temporary opportunity worth investigating.`;
      default:
        return 'Alert conditions were met based on configured thresholds.';
    }
  };
  
  // Generate "What you should consider" explanation
  const getWhatToDo = (): string => {
    return alert.suggestedAction || 'Review the data and decide if action is needed.';
  };

  return (
    <Card className={`${severity.bgColor} border-l-4 ${severity.borderColor} ${alert.acknowledged ? 'opacity-60' : ''}`}>
      <CardContent className="py-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className={`p-2 rounded-full ${severity.bgColor} ${severity.color}`}>
              {typeConfig.icon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-gray-900">{alert.title}</h3>
                {alert.acknowledged && (
                  <Badge variant="outline" className="text-xs">Acknowledged</Badge>
                )}
              </div>
              <p className="text-sm text-gray-600 mt-1">{alert.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge className={`${severity.color} ${severity.bgColor} border`}>
              {severity.label}
            </Badge>
          </div>
        </div>

        {/* Meta info */}
        <div className="flex flex-wrap gap-4 mt-3 text-sm text-gray-500 ml-12">
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatDistanceToNow(alert.createdAt, { addSuffix: true })}
          </span>
          {alert.region && <span>Region: {formatRegion(alert.region)}</span>}
          {alert.category && <span>Category: {formatCategory(alert.category)}</span>}
          {alert.channel && <span>Channel: {alert.channel}</span>}
        </div>

        {/* Expandable Details */}
        <div className="mt-4 ml-12">
          <button 
            onClick={() => setExpanded(!expanded)}
            className="text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1"
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            {expanded ? 'Hide details' : 'Show details'}
          </button>
          
          {expanded && (
            <div className="mt-3 space-y-3">
              {/* Why it triggered */}
              <div className="p-3 bg-white rounded-lg border">
                <p className="text-sm font-medium text-gray-700 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  Why this triggered
                </p>
                <p className="text-sm text-gray-600 mt-1">{getWhyTriggered()}</p>
              </div>

              {/* What to do */}
              <div className="p-3 bg-white rounded-lg border">
                <p className="text-sm font-medium text-gray-700 flex items-center gap-2">
                  <ArrowRight className="h-4 w-4 text-blue-500" />
                  What you should consider
                </p>
                <p className="text-sm text-gray-600 mt-1">{getWhatToDo()}</p>
              </div>

              {/* Acknowledge Button */}
              {!alert.acknowledged && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onAcknowledge}
                  className="mt-2"
                >
                  <Check className="h-4 w-4 mr-2" />
                  Mark as Acknowledged
                </Button>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
