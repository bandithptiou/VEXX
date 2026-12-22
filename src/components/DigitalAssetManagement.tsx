import React, { useEffect, useMemo, useState } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { Plus, Pencil, Trash2, Eye, X, TrendingDown, Search } from 'lucide-react';
import {
  AssetCondition,
  AssetStatus,
  CurrencyCode,
  DigitalAsset,
  DigitalAssetCategory,
} from '../types/banking';
import {
  calculateAssetDepreciation,
  convertCurrency,
  formatCurrency,
  generateAssetValuationHistory,
} from '../utils/financialCalculations';
import { RolePermissions } from '../config/roles';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { EmptyState } from './ui/EmptyState';
import {
  CHART_ANIMATION,
  CHART_AXIS_TICK,
  CHART_COLORS,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CHART_TOOLTIP_ITEM_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
  CHART_TOOLTIP_STYLE,
  DONUT_PALETTE,
  formatChartAxisCurrency,
  formatChartTooltipCurrency,
} from './charts/chartTheme';

const ASSET_CATEGORIES: DigitalAssetCategory[] = [
  'Cash & Cash Equivalents',
  'Loans & Advances',
  'Buildings & Properties',
  'Equipment',
  'IT Infrastructure',
  'Investments',
];

const CHART_COLORS_LIST = DONUT_PALETTE;

interface DigitalAssetManagementProps {
  assets: DigitalAsset[];
  currency: CurrencyCode;
  permissions: RolePermissions;
  initialSubView?: 'registry' | 'valuation';
  openAddSignal?: number;
  onAddAsset: (asset: Omit<DigitalAsset, 'id' | 'assetCode'>) => void;
  onUpdateAsset: (asset: DigitalAsset) => void;
  onDeleteAsset: (assetId: string) => void;
}

export function DigitalAssetManagement({
  assets,
  currency,
  permissions,
  initialSubView = 'registry',
  openAddSignal,
  onAddAsset,
  onUpdateAsset,
  onDeleteAsset,
}: DigitalAssetManagementProps) {
  const [categoryFilter, setCategoryFilter] = useState<'All' | DigitalAssetCategory>('All');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DigitalAsset | null>(null);
  const [viewing, setViewing] = useState<DigitalAsset | null>(null);
  const [deleting, setDeleting] = useState<DigitalAsset | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<DigitalAssetCategory>('IT Infrastructure');
  const [purchaseValueUsd, setPurchaseValueUsd] = useState('');
  const [currentValueUsd, setCurrentValueUsd] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('2026-01-15');
  const [depRate, setDepRate] = useState('15');
  const [condition, setCondition] = useState<AssetCondition>('Excellent');
  const [status, setStatus] = useState<AssetStatus>('Operational');
  const [location, setLocation] = useState('Phnom Penh HQ');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (openAddSignal && openAddSignal > 0 && permissions.canManageAssets) {
      openNewModal();
    }
  }, [openAddSignal]);

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      const catMatch = categoryFilter === 'All' || a.category === categoryFilter;
      const qMatch =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.assetCode.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [assets, categoryFilter, search]);

  const summary = useMemo(() => {
    const totalPurchase = assets.reduce((s, a) => s + a.purchaseValueUsd, 0);
    const totalCurrent = assets.reduce((s, a) => s + a.currentValueUsd, 0);
    const totalDep = assets.reduce(
      (s, a) => s + Math.max(0, a.purchaseValueUsd - a.currentValueUsd),
      0
    );
    return { totalPurchase, totalCurrent, totalDep };
  }, [assets]);

  const categoryBreakdown = useMemo(() => {
    return ASSET_CATEGORIES.map((cat) => {
      const items = assets.filter((a) => a.category === cat);
      const valueUsd = items.reduce((s, a) => s + a.currentValueUsd, 0);
      return {
        name: cat,
        count: items.length,
        value: convertCurrency(valueUsd, currency),
        valueUsd,
      };
    });
  }, [assets, currency]);

  const pieData = categoryBreakdown.filter((item) => item.valueUsd > 0);

  const openNewModal = () => {
    setEditing(null);
    setName('');
    setCategory('IT Infrastructure');
    setPurchaseValueUsd('');
    setCurrentValueUsd('');
    setPurchaseDate('2026-06-01');
    setDepRate('15');
    setCondition('Excellent');
    setStatus('Operational');
    setLocation('Phnom Penh Head Office');
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEditModal = (a: DigitalAsset) => {
    setEditing(a);
    setName(a.name);
    setCategory(a.category);
    setPurchaseValueUsd(String(a.purchaseValueUsd));
    setCurrentValueUsd(String(a.currentValueUsd));
    setPurchaseDate(a.purchaseDate);
    setDepRate(String(a.annualDepreciationRate));
    setCondition(a.condition);
    setStatus(a.status);
    setLocation(a.location);
    setErrorMsg('');
    setModalOpen(true);
  };

  const handleRecordDepreciation = (asset: DigitalAsset) => {
    const { annualDepreciationChargeUsd } = calculateAssetDepreciation(asset);
    if (annualDepreciationChargeUsd <= 0) return;
    const nextValue = Math.max(0, Number((asset.currentValueUsd - annualDepreciationChargeUsd).toFixed(2)));
    const updated: DigitalAsset = { ...asset, currentValueUsd: nextValue };
    onUpdateAsset(updated);
    if (viewing?.id === asset.id) setViewing(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pVal = Number(purchaseValueUsd);
    const cVal = Number(currentValueUsd);
    const dRate = Number(depRate);

    if (name.trim().length < 3) {
      setErrorMsg('Asset name must be at least 3 characters.');
      return;
    }
    if (Number.isNaN(pVal) || pVal <= 0 || Number.isNaN(cVal) || cVal < 0) {
      setErrorMsg('Please enter valid purchase and current estimated USD values.');
      return;
    }
    if (Number.isNaN(dRate) || dRate < 0 || dRate > 100) {
      setErrorMsg('Depreciation rate must be between 0% and 100%.');
      return;
    }

    const payload = {
      name: name.trim(),
      category,
      purchaseValueUsd: Number(pVal.toFixed(2)),
      currentValueUsd: Number(cVal.toFixed(2)),
      purchaseDate,
      annualDepreciationRate: Number(dRate.toFixed(2)),
      condition,
      status,
      location: location.trim() || 'Head Office',
    };

    if (editing) {
      const updated = { ...editing, ...payload };
      onUpdateAsset(updated);
      if (viewing?.id === updated.id) setViewing(updated);
    } else {
      onAddAsset(payload);
    }
    setModalOpen(false);
  };

  const viewingHistory = viewing
    ? generateAssetValuationHistory(viewing).map((pt) => ({
        label: pt.label,
        value: convertCurrency(pt.bookValueUsd, currency),
      }))
    : [];

  return (
    <div className="space-y-6">
      {/* Portfolio Valuation Overview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 grid grid-cols-1 gap-4">
          <div className="vexx-hero-surface text-white rounded-2xl p-5">
            <div className="text-xs font-medium text-[#8E9299]">
              {initialSubView === 'valuation'
                ? 'Current Estimated Asset Valuation'
                : 'Total Digital Asset Registry Value'}
            </div>
            <div className="mt-1.5 text-3xl font-display font-bold tabular-nums">
              {formatCurrency(summary.totalCurrent, currency)}
            </div>
            <div className="mt-1 text-xs text-[#8E9299]">
              Across {assets.length} digitized banking &amp; physical assets
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="vexx-card p-4">
              <div className="text-xs font-medium text-[#8E9299]">Purchase Value</div>
              <div className="mt-1 text-lg font-display font-bold text-[#FFFFFF] tabular-nums">
                {formatCurrency(summary.totalPurchase, currency, { compact: true })}
              </div>
              <div className="text-[11px] text-[#636366] mt-0.5">Acquisition cost</div>
            </div>
            <div className="vexx-card p-4">
              <div className="text-xs font-medium text-[#8E9299]">Depreciation</div>
              <div className="mt-1 text-lg font-display font-bold text-[#E9B949] tabular-nums">
                {formatCurrency(summary.totalDep, currency, { compact: true })}
              </div>
              <div className="text-[11px] text-[#636366] mt-0.5">Accumulated</div>
            </div>
          </div>
        </div>

        <section className="xl:col-span-7 vexx-card p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-2">
            <div>
              <h2 className="text-base font-display font-semibold text-[#FFFFFF]">
                Asset Allocation by Category
              </h2>
              <p className="text-xs text-[#8E9299]">
                Traditional cash, property, equipment, and credit digitized into live records
              </p>
            </div>
            {permissions.canManageAssets && (
              <button
                type="button"
                onClick={openNewModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#DFFF35] hover:bg-[#C5E32B] text-[#000000] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Asset</span>
              </button>
            )}
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={2}
                  isAnimationActive={false}
                >
                {pieData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={CHART_COLORS_LIST[idx % CHART_COLORS_LIST.length]}
                      stroke={CHART_COLORS.background}
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  formatter={(value) => formatChartTooltipCurrency(value, currency)}
                />
                <Legend
                  wrapperStyle={CHART_LEGEND_STYLE}
                  formatter={(value) => (
                    <span style={{ color: CHART_COLORS.tertiary }}>{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Clickable Asset Category Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        <button
          type="button"
          onClick={() => setCategoryFilter('All')}
          className={`p-3.5 text-left rounded-2xl border transition-colors ${
            categoryFilter === 'All'
              ? 'bg-[#DFFF35] text-[#000000] border-[#C5E32B] shadow-sm'
              : 'vexx-card hover:border-[#DFFF35]/60'
          }`}
        >
          <div className={`text-[11px] font-medium ${categoryFilter === 'All' ? 'text-[#000000]/80' : 'text-[#8E9299]'}`}>
            All Assets
          </div>
          <div className={`text-base font-display font-bold mt-1 tabular-nums ${categoryFilter === 'All' ? 'text-[#000000]' : 'text-[#FFFFFF]'}`}>
            {assets.length}
          </div>
          <div className={`text-[10px] ${categoryFilter === 'All' ? 'text-[#000000]/70' : 'text-[#636366]'}`}>
            Full registry
          </div>
        </button>
        {categoryBreakdown.map((cat) => {
          const active = categoryFilter === cat.name;
          return (
            <button
              key={cat.name}
              type="button"
              onClick={() => setCategoryFilter(cat.name as DigitalAssetCategory)}
              className={`p-3.5 text-left rounded-2xl border transition-colors ${
                active
                  ? 'bg-[#DFFF35] text-[#000000] border-[#C5E32B] shadow-sm'
                  : 'vexx-card hover:border-[#DFFF35]/60'
              }`}
            >
              <div
                className={`text-[11px] font-medium truncate ${
                  active ? 'text-[#000000]/80' : 'text-[#8E9299]'
                }`}
                title={cat.name}
              >
                {cat.name}
              </div>
              <div className={`text-sm font-display font-bold mt-1 tabular-nums truncate ${active ? 'text-[#000000]' : 'text-[#FFFFFF]'}`}>
                {formatCurrency(cat.valueUsd, currency, { compact: true })}
              </div>
              <div className={`text-[10px] ${active ? 'text-[#000000]/70' : 'text-[#636366]'}`}>
                {cat.count} item{cat.count === 1 ? '' : 's'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Asset Table */}
      <div className="vexx-card overflow-hidden">
        <div className="p-4 border-b border-[#222224] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#636366] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="asset-search" className="sr-only">
              Search digital assets
            </label>
            <input
              id="asset-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search asset name, code, or location..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-[#222224] rounded-xl focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
            />
          </div>
          <span className="text-xs text-[#8E9299] tabular-nums">
            Showing {filteredAssets.length} of {assets.length} assets
          </span>
        </div>

        {filteredAssets.length === 0 ? (
          <EmptyState
            title="No assets match your filter"
            description="Reset the category filter or search query to inspect the full registry."
            actionLabel="Show All Assets"
            onAction={() => {
              setCategoryFilter('All');
              setSearch('');
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#222224] bg-[#222224]/70 text-xs font-semibold text-[#8E9299]">
                  <th className="py-3 px-4">Asset ID</th>
                  <th className="py-3 px-4">Asset Name &amp; Category</th>
                  <th className="py-3 px-4 text-right">Purchase Value</th>
                  <th className="py-3 px-4 text-right">Current Value</th>
                  <th className="py-3 px-4 text-right">Depreciation</th>
                  <th className="py-3 px-4">Condition / Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222224] text-sm">
                {filteredAssets.map((a) => {
                  const dep = calculateAssetDepreciation(a);
                  return (
                    <tr
                      key={a.id}
                      onClick={() => setViewing(a)}
                      className="hover:bg-[#222224]/70 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-[#FFFFFF] whitespace-nowrap">
                        {a.assetCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#FFFFFF]">{a.name}</div>
                        <div className="text-xs text-[#8E9299]">
                          {a.category} · {a.location}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-[#8E9299] tabular-nums whitespace-nowrap">
                        {formatCurrency(a.purchaseValueUsd, currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-[#FFFFFF] tabular-nums whitespace-nowrap">
                        {formatCurrency(a.currentValueUsd, currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-[#8E9299] tabular-nums whitespace-nowrap">
                        <div>{formatCurrency(dep.accumulatedDepreciationUsd, currency)}</div>
                        <div className="text-[11px] text-[#636366]">
                          {a.annualDepreciationRate}%/yr ({dep.depreciationPercent}%)
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span className="text-[#FFFFFF]">{a.condition}</span>
                        <span className="text-[#8E9299]"> · </span>
                        <span
                          className={
                            a.status === 'Under Maintenance'
                              ? 'text-[#E9B949] font-semibold'
                              : a.status === 'Retired'
                                ? 'text-[#F6465D] font-semibold'
                                : 'text-[#DFFF35] font-semibold'
                          }
                        >
                          {a.status}
                        </span>
                      </td>
                      <td
                        className="py-3 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewing(a)}
                            aria-label={`View details for ${a.name}`}
                            className="p-1.5 rounded-lg text-[#8E9299] hover:text-[#DFFF35] hover:bg-[#DFFF35]/15"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {permissions.canManageAssets && (
                            <button
                              type="button"
                              onClick={() => openEditModal(a)}
                              aria-label={`Edit asset ${a.name}`}
                              className="p-1.5 rounded-lg text-[#8E9299] hover:text-[#DFFF35] hover:bg-[#DFFF35]/15"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          )}
                          {permissions.canDeleteAssets && (
                            <button
                              type="button"
                              onClick={() => setDeleting(a)}
                              aria-label={`Delete asset ${a.name}`}
                              className="p-1.5 rounded-lg text-[#8E9299] hover:text-[#F6465D] hover:bg-[#F6465D]/15"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Asset Details & Valuation History Drawer */}
      {viewing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Asset details for ${viewing.name}`}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex justify-end"
          onClick={() => setViewing(null)}
        >
          <div
            className="w-full max-w-md bg-[#1C1C1E] h-full overflow-y-auto shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="vexx-hero-surface text-white p-6 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-mono text-[#DFFF35]">{viewing.assetCode}</span>
                  <h3 className="text-lg font-display font-semibold mt-0.5 leading-snug">
                    {viewing.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setViewing(null)}
                  aria-label="Close asset detail drawer"
                  className="p-1.5 rounded-lg text-[#8E9299] hover:text-[#FFFFFF] hover:bg-[#222224]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="text-3xl font-display font-bold tabular-nums">
                {formatCurrency(viewing.currentValueUsd, currency)}
              </div>
              <div className="text-xs text-[#DFFF35]">
                {viewing.category} · {viewing.status}
              </div>
            </div>

            <div className="p-6 space-y-5 flex-1">
              {/* Valuation History Chart */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-[#8E9299]">
                  Valuation History Curve ({currency})
                </h4>
                <div className="h-[180px] w-full rounded-xl bg-[#141414] border border-[#222224] p-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={viewingHistory} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
                      <CartesianGrid {...CHART_GRID_PROPS} />
                      <XAxis dataKey="label" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                      <YAxis
                        tick={CHART_AXIS_TICK}
                        axisLine={false}
                        tickLine={false}
                        width={60}
                        tickFormatter={(v) => formatChartAxisCurrency(v, currency)}
                      />
                      <Tooltip
                        contentStyle={CHART_TOOLTIP_STYLE}
                        itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                        labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                        formatter={(val) => formatChartTooltipCurrency(val, currency)}
                      />
                      <Area
                        type="monotone"
                        dataKey="value"
                        name="Book Value"
                        stroke={CHART_COLORS.primary}
                        strokeWidth={2}
                        fill={CHART_COLORS.primary}
                        fillOpacity={0.12}
                        {...CHART_ANIMATION}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="divide-y divide-[#222224] text-xs">
                <div className="py-2.5 flex justify-between">
                  <span className="text-[#8E9299]">Purchase Value</span>
                  <span className="font-mono font-semibold text-[#FFFFFF] tabular-nums">
                    {formatCurrency(viewing.purchaseValueUsd, currency)}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-[#8E9299]">Purchase Date</span>
                  <span className="font-mono text-[#FFFFFF]">{viewing.purchaseDate}</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-[#8E9299]">Annual Depreciation Rate</span>
                  <span className="font-mono text-[#FFFFFF]">{viewing.annualDepreciationRate}%</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-[#8E9299]">Annual Charge</span>
                  <span className="font-mono text-[#E9B949] tabular-nums">
                    {formatCurrency(calculateAssetDepreciation(viewing).annualDepreciationChargeUsd, currency)}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-[#8E9299]">Condition</span>
                  <span className="text-[#FFFFFF] font-medium">{viewing.condition}</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-[#8E9299]">Location</span>
                  <span className="text-[#FFFFFF]">{viewing.location}</span>
                </div>
              </div>

              {/* Contextual Actions */}
              {permissions.canManageAssets && (
                <div className="grid grid-cols-1 gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(viewing)}
                    className="w-full py-2.5 rounded-xl bg-[#DFFF35] hover:bg-[#C5E32B] text-[#000000] text-xs font-semibold transition-colors"
                  >
                    Update Valuation &amp; Details
                  </button>
                  {viewing.annualDepreciationRate > 0 && viewing.currentValueUsd > 0 && (
                    <button
                      type="button"
                      onClick={() => handleRecordDepreciation(viewing)}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#E9B949]/15 hover:bg-[#E9B949]/20 text-[#E9B949] border border-[#E9B949]/45 text-xs font-semibold transition-colors"
                    >
                      <TrendingDown className="w-3.5 h-3.5" />
                      <span>
                        Record 1-Year Depreciation (−
                        {formatCurrency(
                          calculateAssetDepreciation(viewing).annualDepreciationChargeUsd,
                          currency
                        )}
                        )
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Asset Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editing ? 'Edit Digital Asset' : 'Register Digital Asset'}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-[#1C1C1E] border border-[#3A3A3C]/40 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-xl animate-modal-in max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-display font-semibold text-[#FFFFFF]">
                {editing ? 'Update Digital Asset Valuation' : 'Register Digital Bank Asset'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close asset modal"
                className="p-1.5 rounded-lg text-[#8E9299] hover:bg-[#141414]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {errorMsg && (
              <div className="p-3 rounded-xl bg-[#F6465D]/15 border border-[#F6465D]/45 text-xs text-[#F6465D]">
                {errorMsg}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label htmlFor="ast-name" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                  Asset Name
                </label>
                <input
                  id="ast-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Phnom Penh KHQR Cloud Switch"
                  className="w-full px-3 py-2 text-sm border border-[#3A3A3C]/35 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ast-cat" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Category
                  </label>
                  <select
                    id="ast-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as DigitalAssetCategory)}
                    className="w-full px-3 py-2 text-sm border border-[#3A3A3C]/40 rounded-xl bg-[#1C1C1E]"
                  >
                    {ASSET_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ast-date" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Purchase Date
                  </label>
                  <input
                    id="ast-date"
                    type="date"
                    required
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#3A3A3C]/35 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="ast-pval" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Purchase Value (USD)
                  </label>
                  <input
                    id="ast-pval"
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={purchaseValueUsd}
                    onChange={(e) => setPurchaseValueUsd(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#3A3A3C]/35 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="ast-cval" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Current Estimated Value (USD)
                  </label>
                  <input
                    id="ast-cval"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={currentValueUsd}
                    onChange={(e) => setCurrentValueUsd(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#3A3A3C]/35 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="ast-dep" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Annual Depreciation (%)
                  </label>
                  <input
                    id="ast-dep"
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    required
                    value={depRate}
                    onChange={(e) => setDepRate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#3A3A3C]/35 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="ast-loc" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Location / Node
                  </label>
                  <input
                    id="ast-loc"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#3A3A3C]/35 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="ast-cond" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Condition
                  </label>
                  <select
                    id="ast-cond"
                    value={condition}
                    onChange={(e) => setCondition(e.target.value as AssetCondition)}
                    className="w-full px-3 py-2 text-sm border border-[#3A3A3C]/40 rounded-xl bg-[#1C1C1E]"
                  >
                    <option value="Excellent">Excellent</option>
                    <option value="Good">Good</option>
                    <option value="Fair">Fair</option>
                    <option value="Needs Upgrade">Needs Upgrade</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ast-status" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Status
                  </label>
                  <select
                    id="ast-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as AssetStatus)}
                    className="w-full px-3 py-2 text-sm border border-[#3A3A3C]/40 rounded-xl bg-[#1C1C1E]"
                  >
                    <option value="Operational">Operational</option>
                    <option value="Appreciating">Appreciating</option>
                    <option value="Under Maintenance">Under Maintenance</option>
                    <option value="Retired">Retired</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#222224]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#FFFFFF] border border-[#222224] rounded-xl hover:bg-[#0A0A0A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-[#000000] bg-[#DFFF35] rounded-xl hover:bg-[#C5E32B]"
                >
                  {editing ? 'Save Changes' : 'Register Asset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Asset Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete Digital Asset?"
        description={
          deleting
            ? `Remove "${deleting.name}" (${deleting.assetCode}) from the bank asset registry? Total Bank Assets and Balance Sheet KPIs will recalculate immediately.`
            : ''
        }
        confirmLabel="Delete Asset"
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) {
            onDeleteAsset(deleting.id);
            if (viewing?.id === deleting.id) setViewing(null);
          }
          setDeleting(null);
        }}
      />
    </div>
  );
}
