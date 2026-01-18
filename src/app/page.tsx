'use client';

import { useEffect, useState, useCallback } from 'react';
import { usePrices } from '@/hooks/usePrices';
import { useRegime } from '@/hooks/useRegime';
import { generateSuggestedMoves } from '@/lib/analysis/moves';
import { loadProcurementHistory } from '@/lib/procurement-store';
import { runFullAnalysis } from '@/lib/procurement-agent';
import { SuggestedMove, CoverageState, RegimeState } from '@/lib/types';
import { ProcurementInsight } from '@/lib/procurement-history';
import { 
  ChevronDown, 
  ChevronUp, 
  RefreshCw,
  Shield,
  AlertCircle,
  CheckCircle,
  Minus,
  TrendingUp,
  TrendingDown,
  MessageSquare,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';

// ============================================
// MAIN DASHBOARD - BRIEFING VIEW
// Designed for 10-second comprehension
// ============================================

export default function DashboardPage() {
  const { 
    currentPrices, 
    historicalPrices, 
    comparisons,
    refresh,
    lastUpdated,
    dataStatus,
  } = usePrices();
  
  const { regime } = useRegime();
  const [moves, setMoves] = useState<SuggestedMove[]>([]);
  const [insights, setInsights] = useState<ProcurementInsight[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showDefence, setShowDefence] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  
  // Load intelligence data
  useEffect(() => {
    loadProcurementHistory();
    const result = runFullAnalysis();
    setInsights(result.insights);
  }, []);
  
  // Generate moves
  useEffect(() => {
    if (comparisons.length > 0 && regime) {
      let coverage: CoverageState | undefined;
      try {
        const saved = localStorage.getItem('realityLayer');
        if (saved) {
          const parsed = JSON.parse(saved);
          coverage = { ...parsed, lastUpdated: new Date(parsed.lastUpdated) };
        }
      } catch {}
      
      const newMoves = generateSuggestedMoves(
        comparisons,
        currentPrices,
        historicalPrices,
        regime,
        coverage
      );
      setMoves(newMoves);
    }
  }, [comparisons, currentPrices, historicalPrices, regime]);
  
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await refresh();
    setTimeout(() => setIsRefreshing(false), 500);
  }, [refresh]);
  
  // Primary positions
  const cattleMove = moves.find(m => m.category === 'cattle' && m.region === 'NSW') 
    || moves.find(m => m.category === 'cattle');
  const lambMove = moves.find(m => m.category === 'lamb' && m.region === 'NSW')
    || moves.find(m => m.category === 'lamb');
  
  return (
    <div className="min-h-screen bg-stone-50">
      {/* Status Bar */}
      <DataStatusBar 
        isLive={dataStatus?.isLive || false}
        lastUpdated={lastUpdated}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
      />
      
      <div className="max-w-3xl mx-auto px-6 py-8">
        <div className="space-y-6">
          
          {/* PRIMARY POSITION */}
          {cattleMove && (
            <PositionCard move={cattleMove} isPrimary />
          )}
          
          {/* MARKET REGIME */}
          {regime && (
            <RegimeCard regime={regime} />
          )}
          
          {/* DECISION DEFENCE */}
          <DefenceSection 
            move={cattleMove}
            regime={regime}
            insights={insights}
            isOpen={showDefence}
            onToggle={() => setShowDefence(!showDefence)}
          />
          
          {/* SECONDARY (LAMB) */}
          {lambMove && (
            <div className="pt-4 border-t border-stone-200">
              <p className="text-xs font-medium text-stone-400 uppercase tracking-wide mb-3">
                Lamb
              </p>
              <PositionCardCompact move={lambMove} />
            </div>
          )}
          
          {/* QUICK LINKS */}
          <QuickLinks showDetails={showDetails} onToggle={() => setShowDetails(!showDetails)} />
          
        </div>
      </div>
    </div>
  );
}

// ============================================
// POSITION CARD (PRIMARY)
// ============================================

function PositionCard({ move, isPrimary }: { move: SuggestedMove; isPrimary: boolean }) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  
  const config = {
    hold: {
      label: 'Hold Position',
      sublabel: 'Maintain current pricing approach',
      color: 'text-sky-700',
      bg: 'bg-sky-50',
      border: 'border-sky-200',
      icon: Minus,
    },
    raise: {
      label: 'Raise Bids',
      sublabel: 'Market conditions support higher offers',
      color: 'text-amber-700',
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      icon: TrendingUp,
    },
    lower: {
      label: 'Lower Bids',
      sublabel: 'Market conditions support reduced offers',
      color: 'text-emerald-700',
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
      icon: TrendingDown,
    },
  }[move.action];
  
  const Icon = config.icon;
  const confidence = move.confidence >= 70 ? 'High' : move.confidence >= 50 ? 'Medium' : 'Low';
  const confidenceColor = move.confidence >= 70 ? 'text-emerald-600' : move.confidence >= 50 ? 'text-amber-600' : 'text-stone-500';
  
  const magnitude = move.action === 'hold' 
    ? '±2c/kg'
    : `${move.magnitude.min > 0 ? '+' : ''}${move.magnitude.min} to ${move.magnitude.max > 0 ? '+' : ''}${move.magnitude.max}c/kg`;
  
  return (
    <div className={`rounded-xl p-6 ${config.bg} ${config.border} border`}>
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <p className="text-xs font-medium text-stone-500 uppercase tracking-wide mb-2">
            Today's Position — Cattle
          </p>
          <div className="flex items-center gap-3">
            <Icon className={`h-10 w-10 ${config.color}`} />
            <div>
              <h1 className={`text-3xl font-bold ${config.color}`}>
                {config.label}
              </h1>
              <p className="text-stone-600">{config.sublabel}</p>
            </div>
          </div>
        </div>
        
        <div className="text-right">
          <p className="text-xs text-stone-400 mb-1">Confidence</p>
          <p className={`text-2xl font-bold ${confidenceColor}`}>{confidence}</p>
        </div>
      </div>
      
      {/* Magnitude */}
      <div className="mb-5 p-4 bg-white/60 rounded-lg">
        <p className="text-sm text-stone-500 mb-1">Suggested Range</p>
        <p className={`text-2xl font-mono font-bold ${config.color}`}>
          {magnitude}
        </p>
      </div>
      
      {/* Reasons - MAX 3 */}
      <div>
        <p className="text-xs font-medium text-stone-500 uppercase tracking-wide mb-3">
          Why This Position Is Defensible
        </p>
        <div className="space-y-2">
          {move.reasons.slice(0, 3).map((reason, i) => (
            <div key={i} className="flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-stone-400 mt-0.5 shrink-0" />
              <p className="text-stone-700">{reason}</p>
            </div>
          ))}
        </div>
      </div>
      
      {/* Low confidence note */}
      {move.confidence < 50 && (
        <div className="mt-5 p-4 bg-white/60 rounded-lg flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-stone-500 mt-0.5 shrink-0" />
          <p className="text-stone-600">
            <strong>Market uncertainty:</strong> Limited recent data. Position reflects available signals but wider outcomes are possible.
          </p>
        </div>
      )}
      
      {/* Price details toggle */}
      {move.priceBreakdown.effectivePrice > 0 && (
        <>
          <button
            onClick={() => setShowBreakdown(!showBreakdown)}
            className="mt-4 text-sm text-stone-500 hover:text-stone-700 flex items-center gap-1"
          >
            {showBreakdown ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            {showBreakdown ? 'Hide' : 'Show'} price breakdown
          </button>
          
          {showBreakdown && (
            <div className="mt-3 p-4 bg-white/60 rounded-lg">
              <div className="grid grid-cols-2 gap-2 text-sm text-stone-600">
                <div>Base price:</div>
                <div className="text-right font-mono">{move.priceBreakdown.basePrice.toFixed(0)}c/kg</div>
                <div>Freight:</div>
                <div className="text-right font-mono">+{move.priceBreakdown.freightAdjustment.toFixed(0)}c/kg</div>
                <div className="font-medium pt-2 border-t">Effective delivered:</div>
                <div className="text-right font-mono font-medium pt-2 border-t">{move.priceBreakdown.effectivePrice.toFixed(0)}c/kg</div>
              </div>
              <p className="text-xs text-stone-400 mt-3">
                Source: {move.provenance.source} · {formatDistanceToNow(move.provenance.lastUpdated, { addSuffix: true })}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ============================================
// POSITION CARD (COMPACT)
// ============================================

function PositionCardCompact({ move }: { move: SuggestedMove }) {
  const config = {
    hold: { label: 'Hold', color: 'text-sky-700', bg: 'bg-sky-50', icon: Minus },
    raise: { label: 'Raise', color: 'text-amber-700', bg: 'bg-amber-50', icon: TrendingUp },
    lower: { label: 'Lower', color: 'text-emerald-700', bg: 'bg-emerald-50', icon: TrendingDown },
  }[move.action];
  
  const Icon = config.icon;
  const magnitude = move.action === 'hold' 
    ? '±2c/kg'
    : `${move.magnitude.min} to ${move.magnitude.max}c/kg`;
  
  return (
    <div className={`p-4 rounded-lg ${config.bg} flex items-center justify-between`}>
      <div className="flex items-center gap-3">
        <Icon className={`h-6 w-6 ${config.color}`} />
        <div>
          <p className={`font-semibold ${config.color}`}>{config.label}</p>
          <p className="text-sm text-stone-600">{move.reasons[0]}</p>
        </div>
      </div>
      <div className="text-right">
        <p className={`font-mono font-medium ${config.color}`}>{magnitude}</p>
        <p className="text-xs text-stone-400">{move.confidence >= 70 ? 'High' : move.confidence >= 50 ? 'Med' : 'Low'} confidence</p>
      </div>
    </div>
  );
}

// ============================================
// REGIME CARD
// ============================================

function RegimeCard({ regime }: { regime: RegimeState }) {
  const configs: Record<string, { label: string; description: string; color: string }> = {
    supply_driven: {
      label: 'Buyer Favourable',
      description: 'Supply is adequate. Sellers more likely to negotiate.',
      color: 'text-emerald-700',
    },
    demand_driven: {
      label: 'Seller Favourable',
      description: 'Competition for stock is elevated.',
      color: 'text-amber-700',
    },
    fx_driven: {
      label: 'Currency Influenced',
      description: 'Exchange rate affecting pricing dynamics.',
      color: 'text-blue-700',
    },
    shock_driven: {
      label: 'Disrupted',
      description: 'Market volatility elevated. Defensive positions prudent.',
      color: 'text-red-700',
    },
    liquidity_driven: {
      label: 'Thin Market',
      description: 'Low volumes. Price discovery less reliable.',
      color: 'text-purple-700',
    },
    neutral: {
      label: 'Balanced',
      description: 'No dominant market force. Standard approaches appropriate.',
      color: 'text-stone-700',
    },
  };
  
  const config = configs[regime.current] || configs.neutral;
  
  return (
    <div className="p-4 bg-white rounded-xl border border-stone-200">
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs font-medium text-stone-400 uppercase tracking-wide">
          Market Conditions
        </p>
        <p className="text-xs text-stone-400">{regime.confidence}% signal strength</p>
      </div>
      <h3 className={`text-lg font-semibold ${config.color}`}>{config.label}</h3>
      <p className="text-sm text-stone-600 mt-1">{config.description}</p>
    </div>
  );
}

// ============================================
// DECISION DEFENCE
// ============================================

function DefenceSection({ 
  move, regime, insights, isOpen, onToggle 
}: { 
  move?: SuggestedMove;
  regime?: RegimeState;
  insights: ProcurementInsight[];
  isOpen: boolean;
  onToggle: () => void;
}) {
  if (!move || !regime) return null;
  
  const talking = generateTalkingPoints(move, regime);
  
  return (
    <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full p-4 flex items-center justify-between hover:bg-stone-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <MessageSquare className="h-5 w-5 text-stone-400" />
          <div className="text-left">
            <p className="font-medium text-stone-800">How to explain this decision</p>
            <p className="text-sm text-stone-500">Talking points for discussions</p>
          </div>
        </div>
        {isOpen ? <ChevronUp className="h-5 w-5 text-stone-400" /> : <ChevronDown className="h-5 w-5 text-stone-400" />}
      </button>
      
      {isOpen && (
        <div className="px-4 pb-4 border-t border-stone-100 pt-4 space-y-4">
          <div className="p-4 bg-stone-50 rounded-lg">
            <p className="text-sm font-medium text-stone-700 mb-2">Position Summary</p>
            <p className="text-stone-700">{talking.summary}</p>
          </div>
          
          <div>
            <p className="text-sm font-medium text-stone-700 mb-2">Supporting Evidence</p>
            <ul className="space-y-2">
              {talking.points.map((point, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-stone-600">
                  <Shield className="h-4 w-4 text-stone-400 mt-0.5 shrink-0" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          
          {talking.caveat && (
            <div className="p-3 bg-amber-50 rounded-lg border border-amber-100">
              <p className="text-sm text-amber-800"><strong>Acknowledge:</strong> {talking.caveat}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function generateTalkingPoints(move: SuggestedMove, regime: RegimeState) {
  const verb = move.action === 'hold' ? 'maintaining' : move.action === 'raise' ? 'increasing' : 'reducing';
  const adverb = move.confidence >= 70 ? '' : move.confidence >= 50 ? 'cautiously ' : 'tentatively ';
  
  let summary = '';
  if (move.action === 'hold') {
    summary = `We are ${adverb}maintaining current pricing levels. This position is supported by stable market conditions and does not expose us to unnecessary execution risk.`;
  } else if (move.action === 'raise') {
    summary = `We are ${adverb}${verb} bid levels within a ${Math.abs(move.magnitude.min)} to ${Math.abs(move.magnitude.max)}c/kg range. Current supply conditions support this approach.`;
  } else {
    summary = `We are ${adverb}${verb} bid levels within a ${Math.abs(move.magnitude.min)} to ${Math.abs(move.magnitude.max)}c/kg range. Market conditions indicate room to do so.`;
  }
  
  const points = [...move.reasons.slice(0, 2)];
  if (regime.current === 'supply_driven') {
    points.push('Current market conditions favour buyers.');
  } else if (regime.current === 'demand_driven') {
    points.push('Competition for stock is elevated.');
  }
  
  let caveat: string | undefined;
  if (move.confidence < 50) {
    caveat = 'Market signals are mixed. Position may need revision.';
  } else if (move.confidence < 70) {
    caveat = 'Some market uncertainty remains.';
  }
  
  return { summary, points: points.slice(0, 3), caveat };
}

// ============================================
// STATUS BAR
// ============================================

function DataStatusBar({ isLive, lastUpdated, onRefresh, isRefreshing }: { 
  isLive: boolean; lastUpdated: Date | null; onRefresh: () => void; isRefreshing: boolean;
}) {
  return (
    <div className={`px-4 py-2 flex items-center justify-between text-sm ${
      isLive ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
    }`}>
      <div className="flex items-center gap-2">
        <div className={`w-2 h-2 rounded-full ${isLive ? 'bg-emerald-500' : 'bg-amber-500'}`} />
        <span>
          {isLive ? 'Live data' : 'Recent data'}
          {lastUpdated && <span className="text-stone-500 ml-2">· {formatDistanceToNow(lastUpdated, { addSuffix: true })}</span>}
        </span>
      </div>
      <button onClick={onRefresh} disabled={isRefreshing} className="flex items-center gap-1 hover:underline disabled:opacity-50">
        <RefreshCw className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`} />
        Refresh
      </button>
    </div>
  );
}

// ============================================
// QUICK LINKS
// ============================================

function QuickLinks({ showDetails, onToggle }: { showDetails: boolean; onToggle: () => void }) {
  return (
    <div className="pt-6 border-t border-stone-200">
      <button onClick={onToggle} className="text-sm text-stone-500 hover:text-stone-700 flex items-center gap-1 mb-4">
        {showDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        {showDetails ? 'Hide' : 'Show'} detailed views
      </button>
      
      {showDetails && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { href: '/moves', label: 'All Positions', desc: 'By region' },
            { href: '/scanner', label: 'Channel Scanner', desc: 'Compare sources' },
            { href: '/intelligence', label: 'Patterns', desc: 'Historical' },
            { href: '/alerts', label: 'Alerts', desc: 'Movements' },
          ].map(link => (
            <Link key={link.href} href={link.href} className="p-3 bg-white rounded-lg border border-stone-200 hover:border-stone-300 hover:shadow-sm transition-all">
              <p className="font-medium text-stone-800 text-sm">{link.label}</p>
              <p className="text-xs text-stone-500">{link.desc}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
