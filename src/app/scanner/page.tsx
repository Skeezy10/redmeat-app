'use client';

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { usePrices } from '@/hooks/usePrices';
import { REGIONS, REGION_CONFIG } from '@/lib/constants';
import { Region, Category, ChannelComparison } from '@/lib/types';
import { 
  RefreshCw, 
  Clock, 
  AlertTriangle, 
  Truck, 
  Info,
  ArrowRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';

// Auto-refresh interval
const AUTO_REFRESH_INTERVAL = 60 * 1000;

export default function ScannerPage() {
  const { comparisons, isLoading, refresh, lastUpdated } = usePrices();
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  // Filters
  const [categoryFilter, setCategoryFilter] = useState<Category | 'all'>('all');
  const [regionFilter, setRegionFilter] = useState<Region | 'all'>('all');

  // Auto-refresh
  useEffect(() => {
    const interval = setInterval(() => refresh(), AUTO_REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [refresh]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refresh();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  // Filter comparisons
  const filteredComparisons = useMemo(() => {
    let filtered = [...comparisons];
    
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(c => c.category === categoryFilter);
    }
    
    if (regionFilter !== 'all') {
      filtered = filtered.filter(c => c.region === regionFilter);
    }
    
    // Sort by best opportunity first
    filtered.sort((a, b) => b.recommendation.savingsVsGrid - a.recommendation.savingsVsGrid);
    
    return filtered;
  }, [comparisons, categoryFilter, regionFilter]);

  if (isLoading && comparisons.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            <div className="h-64 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Demo Banner */}
      <div className="bg-amber-50 border-b border-amber-200 px-4 py-2">
        <div className="max-w-6xl mx-auto flex items-center gap-2 text-amber-800 text-sm">
          <Info className="h-4 w-4" />
          <span><strong>Demo Mode</strong> — Prices are simulated. Upload your grids for real data.</span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Channel Scanner</h1>
            <p className="text-gray-600 mt-1">
              Compare Grid vs Saleyard vs Direct — find the cheapest channel by region
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Clock className="h-4 w-4" />
              <span>Updated {lastUpdated ? formatDistanceToNow(lastUpdated, { addSuffix: true }) : 'just now'}</span>
            </div>
            <Button onClick={handleRefresh} variant="outline" size="sm" disabled={isRefreshing}>
              <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap gap-4 items-center">
              <span className="text-sm font-medium text-gray-700">Filter by:</span>
              
              <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v as Category | 'all')}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="cattle">Cattle</SelectItem>
                  <SelectItem value="lamb">Lamb</SelectItem>
                </SelectContent>
              </Select>

              <Select value={regionFilter} onValueChange={(v) => setRegionFilter(v as Region | 'all')}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Region" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Regions</SelectItem>
                  {REGIONS.map(r => (
                    <SelectItem key={r} value={r}>{r} {REGION_CONFIG[r].isRemote ? '(Remote)' : ''}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <span className="text-sm text-gray-500 ml-auto">
                {filteredComparisons.length} results
              </span>
            </div>
          </CardContent>
        </Card>

        {/* ===== MAIN COMPARISON TABLE ===== */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xl">Channel Comparison</CardTitle>
            <p className="text-sm text-gray-500">
              All prices in c/kg dressed weight, adjusted for transport to your facility
            </p>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="font-semibold">Region</TableHead>
                    <TableHead className="font-semibold">Category</TableHead>
                    <TableHead className="font-semibold text-right">Grid</TableHead>
                    <TableHead className="font-semibold text-right">Saleyard</TableHead>
                    <TableHead className="font-semibold text-right">Direct</TableHead>
                    <TableHead className="font-semibold text-center">Freight Impact</TableHead>
                    <TableHead className="font-semibold text-center">Confidence</TableHead>
                    <TableHead className="font-semibold">Suggested Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredComparisons.map((comparison) => (
                    <ComparisonRow key={`${comparison.region}-${comparison.category}`} comparison={comparison} />
                  ))}
                </TableBody>
              </Table>
            </div>
            
            {filteredComparisons.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No data matching your filters.
              </div>
            )}
          </CardContent>
        </Card>

        {/* ===== WA/NT WARNING ===== */}
        <Card className="bg-orange-50 border-orange-200">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <Truck className="h-6 w-6 text-orange-600 mt-0.5" />
              <div>
                <p className="font-semibold text-orange-900">WA &amp; NT: Signal Only</p>
                <p className="text-sm text-orange-800 mt-1">
                  Saleyard prices for Western Australia and Northern Territory are <strong>directional signals only</strong>. 
                  These regions have limited saleyard activity. Freight costs are significant:
                </p>
                <ul className="text-sm text-orange-800 mt-2 space-y-1">
                  <li>• <strong>WA:</strong> ~12c/kg freight adjustment (~800km average)</li>
                  <li>• <strong>NT:</strong> ~18c/kg freight adjustment (~1200km average)</li>
                </ul>
                <p className="text-sm text-orange-800 mt-2">
                  For WA/NT, use Grid or Direct channels with specific freight quotes.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ===== LEGEND ===== */}
        <Card>
          <CardContent className="pt-6">
            <h3 className="font-semibold text-gray-900 mb-3">How to Read This Table</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-medium text-gray-700">Effective Price (c/kg)</p>
                <p className="text-gray-600">Base price + transport cost. This is your all-in cost.</p>
              </div>
              <div>
                <p className="font-medium text-gray-700">Freight Impact</p>
                <p className="text-gray-600">Transport cost added to base price. Higher = further from your facility.</p>
              </div>
              <div>
                <p className="font-medium text-gray-700">Confidence</p>
                <p className="text-gray-600">
                  <span className="text-green-600 font-medium">High</span> = Recent, reliable data. 
                  <span className="text-yellow-600 font-medium ml-2">Medium</span> = Some uncertainty. 
                  <span className="text-red-600 font-medium ml-2">Low</span> = Treat as directional only.
                </p>
              </div>
              <div>
                <p className="font-medium text-gray-700">Suggested Action</p>
                <p className="text-gray-600">Plain-English recommendation. "Lean Grid" = Grid is best. "Saleyard Opportunistic" = Check saleyard for deals.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Navigation */}
        <div className="flex justify-between items-center text-sm">
          <Link href="/" className="text-blue-600 hover:underline flex items-center gap-1">
            ← Back to Dashboard
          </Link>
          <Link href="/grids" className="text-blue-600 hover:underline flex items-center gap-1">
            Upload Grids <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

// ===== COMPARISON ROW COMPONENT =====

function ComparisonRow({ comparison }: { comparison: ChannelComparison }) {
  const isRemote = REGION_CONFIG[comparison.region].isRemote;
  const isSignalOnly = isRemote; // WA and NT are signal-only
  
  // Get suggested action in plain English
  const getSuggestedAction = (): { text: string; color: string } => {
    const savings = comparison.recommendation.savingsVsGrid;
    const channel = comparison.recommendation.preferredChannel;
    const confidence = comparison.recommendation.confidence;
    
    // Remote regions
    if (isRemote) {
      return { 
        text: 'Use Grid or Direct (remote region)', 
        color: 'text-orange-700 bg-orange-50' 
      };
    }
    
    // Low confidence
    if (confidence < 50) {
      return { 
        text: 'Data uncertain — verify before acting', 
        color: 'text-yellow-700 bg-yellow-50' 
      };
    }
    
    // Strong opportunity
    if (savings >= 10) {
      return { 
        text: `Strong: ${channel.charAt(0).toUpperCase() + channel.slice(1)} (${savings.toFixed(0)}c saving)`, 
        color: 'text-green-700 bg-green-50' 
      };
    }
    
    // Moderate opportunity
    if (savings >= 5) {
      return { 
        text: `${channel.charAt(0).toUpperCase() + channel.slice(1)} Opportunistic`, 
        color: 'text-blue-700 bg-blue-50' 
      };
    }
    
    // Grid competitive
    if (channel === 'grid' || savings < 3) {
      return { 
        text: 'Lean Grid — competitive', 
        color: 'text-gray-700 bg-gray-50' 
      };
    }
    
    return { 
      text: 'Check all channels', 
      color: 'text-gray-700 bg-gray-50' 
    };
  };
  
  const getConfidenceBadge = (confidence: number) => {
    if (confidence >= 70) {
      return <Badge variant="success">High</Badge>;
    }
    if (confidence >= 50) {
      return <Badge variant="warning">Medium</Badge>;
    }
    return <Badge variant="destructive">Low</Badge>;
  };
  
  const getFreightImpact = () => {
    const freight = comparison.grid?.transportCost || 0;
    if (freight >= 15) return { text: `+${freight.toFixed(0)}c (Very High)`, color: 'text-red-600' };
    if (freight >= 10) return { text: `+${freight.toFixed(0)}c (High)`, color: 'text-orange-600' };
    if (freight >= 5) return { text: `+${freight.toFixed(0)}c`, color: 'text-yellow-600' };
    return { text: `+${freight.toFixed(0)}c`, color: 'text-gray-600' };
  };
  
  const suggestedAction = getSuggestedAction();
  const freightImpact = getFreightImpact();

  return (
    <TableRow className={isSignalOnly ? 'bg-orange-50/50' : ''}>
      <TableCell className="font-medium">
        <div className="flex items-center gap-2">
          {comparison.region}
          {isRemote && (
            <Badge variant="outline" className="text-xs bg-orange-100 text-orange-700 border-orange-300">
              Signal Only
            </Badge>
          )}
        </div>
      </TableCell>
      <TableCell className="capitalize">{comparison.category}</TableCell>
      
      {/* Grid Price */}
      <TableCell className="text-right font-mono">
        {comparison.grid ? (
          <span className="font-semibold">{comparison.grid.effectivePrice.toFixed(0)}c</span>
        ) : '—'}
      </TableCell>
      
      {/* Saleyard Price */}
      <TableCell className="text-right font-mono">
        {comparison.saleyard ? (
          <span className={isSignalOnly ? 'text-orange-600 italic' : ''}>
            {comparison.saleyard.effectivePrice.toFixed(0)}c
            {isSignalOnly && <span className="text-xs ml-1">*</span>}
          </span>
        ) : '—'}
      </TableCell>
      
      {/* Direct Price */}
      <TableCell className="text-right font-mono">
        {comparison.direct ? (
          <span>{comparison.direct.effectivePrice.toFixed(0)}c</span>
        ) : '—'}
      </TableCell>
      
      {/* Freight Impact */}
      <TableCell className="text-center">
        <span className={`text-sm ${freightImpact.color}`}>
          {freightImpact.text}
        </span>
      </TableCell>
      
      {/* Confidence */}
      <TableCell className="text-center">
        {getConfidenceBadge(comparison.recommendation.confidence)}
      </TableCell>
      
      {/* Suggested Action */}
      <TableCell>
        <span className={`inline-block px-2 py-1 rounded text-sm font-medium ${suggestedAction.color}`}>
          {suggestedAction.text}
        </span>
      </TableCell>
    </TableRow>
  );
}
