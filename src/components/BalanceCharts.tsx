import React, { useState } from 'react';
import {
  Scale,
  Sparkles,
  Flame,
  Zap,
  Repeat,
  CheckCircle,
  Users,
} from 'lucide-react';
import { UnifiedTask, FamilyMember, FamilyCategory } from '../types';

interface BalanceChartsProps {
  tasks: UnifiedTask[];
  members: FamilyMember[];
  categories: FamilyCategory[];
}

export const BalanceCharts: React.FC<BalanceChartsProps> = ({ tasks, members, categories }) => {
  const [scope, setScope] = useState<'routines' | 'all'>('routines');

  const parentMembers = members.filter((m) => m.isPartner || m.role === 'parent');

  if (parentMembers.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-10 sm:p-14 text-center border border-slate-200 shadow-xs">
        <div className="w-14 h-14 mx-auto mb-4 rounded-3xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-600">
          <Scale className="w-7 h-7" />
        </div>
        <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
          Household Dedication & Harmony
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 mt-2 max-w-md mx-auto leading-relaxed">
          No parent or partner members have been configured yet. Add members in Family Settings to analyze and balance recurring chores.
        </p>
      </div>
    );
  }

  const dad = parentMembers[0];
  const mom = parentMembers[1] || parentMembers[0];

  // Relevant tasks based on scope
  const targetTasks = tasks.filter((t) => {
    if (scope === 'routines') return t.isRecurring;
    return true; // all (routines + one-off events)
  });

  const getWeight = (t: UnifiedTask) => (t.priority === 'high' ? 2 : 1);

  const dadTasks = targetTasks.filter((t) => t.assignedTo === dad?.id);
  const momTasks = parentMembers.length > 1 ? targetTasks.filter((t) => t.assignedTo === mom?.id) : [];

  // Weighted Dedication Points (High = 2, Low = 1)
  const dadWeighted = dadTasks.reduce((sum, t) => sum + getWeight(t), 0);
  const momWeighted = momTasks.reduce((sum, t) => sum + getWeight(t), 0);

  const totalWeighted = dadWeighted + momWeighted;

  // Percentage distribution (Collaborative harmony, no 'vs')
  const dadPercent = totalWeighted > 0 ? Math.round((dadWeighted / totalWeighted) * 100) : 50;
  const momPercent = totalWeighted > 0 ? 100 - dadPercent : 50;

  // Counts of high vs standard
  const dadHighCount = dadTasks.filter((t) => t.priority === 'high').length;
  const dadLowCount = dadTasks.filter((t) => t.priority !== 'high').length;

  const momHighCount = momTasks.filter((t) => t.priority === 'high').length;
  const momLowCount = momTasks.filter((t) => t.priority !== 'high').length;

  // Status message
  const diff = Math.abs(dadPercent - momPercent);
  let statusBanner = {
    title: 'Harmonious Co-Responsibility',
    desc: 'Household routines and commitments are well balanced considering task dedication levels.',
    border: 'border-teal-200',
    bg: 'bg-teal-50',
    text: 'text-teal-950',
  };

  if (parentMembers.length > 1 && diff > 20) {
    const moreTasksParent = dadPercent > momPercent ? dad?.name : mom?.name;
    const partner = dadPercent > momPercent ? mom?.name : dad?.name;
    statusBanner = {
      title: `${moreTasksParent} currently carries more overall dedication`,
      desc: `Consider swapping a high-dedication routine to ${partner} to maintain domestic harmony.`,
      border: 'border-amber-200',
      bg: 'bg-amber-50',
      text: 'text-amber-950',
    };
  }

  // Category breakdown weighted
  const categoryStats = categories.map((cat) => {
    const catTasks = targetTasks.filter((t) => t.categories && t.categories.includes(cat.id));
    const dWeighted = catTasks
      .filter((t) => t.assignedTo === dad?.id)
      .reduce((sum, t) => sum + getWeight(t), 0);
    const mWeighted = catTasks
      .filter((t) => t.assignedTo === mom?.id)
      .reduce((sum, t) => sum + getWeight(t), 0);

    const totalCat = dWeighted + mWeighted;
    const dPercent = totalCat > 0 ? Math.round((dWeighted / totalCat) * 100) : 50;
    const mPercent = totalCat > 0 ? 100 - dPercent : 50;

    return {
      category: cat,
      dadScore: dWeighted,
      momScore: mWeighted,
      total: totalCat,
      dadPercent: dPercent,
      momPercent: mPercent,
    };
  }).filter((s) => s.total > 0 || scope === 'routines');

  return (
    <div className="space-y-6">
      
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl p-5 border border-slate-200 shadow-xs">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-800 text-xs font-bold uppercase tracking-wider mb-1 border border-teal-200">
            <Scale className="w-3.5 h-3.5" />
            Domestic Harmony & Weighted Dedication
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Household Balance Overview
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            High dedication tasks (heavy time/effort) are weighted higher than quick daily chores.
          </p>
        </div>

        {/* Scope Selector */}
        <div className="flex bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setScope('routines')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              scope === 'routines'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Repeat className="w-3.5 h-3.5 text-teal-600" />
            Recurring Routines
          </button>
          <button
            onClick={() => setScope('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              scope === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CheckCircle className="w-3.5 h-3.5 text-indigo-600" />
            All Tasks & Events
          </button>
        </div>
      </div>

      {/* Main Balance Visual Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs">
        
        {/* Status Callout Banner */}
        <div className={`p-4 rounded-2xl border ${statusBanner.border} ${statusBanner.bg} mb-6 flex items-start gap-3`}>
          <div className="p-2 rounded-xl bg-white shadow-xs text-xl">
            <Sparkles className="w-5 h-5 text-teal-600" />
          </div>
          <div>
            <h4 className={`font-extrabold text-sm sm:text-base ${statusBanner.text}`}>
              {statusBanner.title}
            </h4>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              {statusBanner.desc}
            </p>
          </div>
        </div>

        {/* Partner Proportion Cards (Teal & Violet) */}
        <div className={`grid ${parentMembers.length > 1 ? 'grid-cols-2 gap-4 sm:gap-8' : 'grid-cols-1 max-w-sm mx-auto'} items-center mb-6`}>
          
          {/* Parent 1 Card (Teal) */}
          <div className="text-center p-4 rounded-2xl bg-teal-50/60 border border-teal-200">
            <div className="w-12 h-12 rounded-2xl bg-teal-600 text-white font-black text-xl flex items-center justify-center mx-auto mb-2 shadow-xs">
              {dad?.avatar || dad?.name?.charAt(0) || 'P'}
            </div>
            <div className="font-extrabold text-sm sm:text-base text-slate-900">
              {dad?.name}
            </div>
            <div className="text-2xl sm:text-4xl font-black text-teal-600 mt-1">
              {parentMembers.length > 1 ? `${dadPercent}%` : `${dadWeighted} pts`}
            </div>
            <div className="text-xs text-slate-500 mt-1 font-semibold">
              {dadTasks.length} {scope === 'routines' ? 'routines' : 'tasks'} ({dadWeighted} dedication points)
            </div>
            <div className="flex items-center justify-center gap-2 mt-2 text-[10px] font-bold text-slate-600">
              <span className="flex items-center gap-0.5 text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-md">
                <Flame className="w-2.5 h-2.5 fill-amber-600" /> {dadHighCount} High
              </span>
              <span className="flex items-center gap-0.5 text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded-md">
                <Zap className="w-2.5 h-2.5" /> {dadLowCount} Standard
              </span>
            </div>
          </div>

          {/* Parent 2 Card (Violet, if exists) */}
          {parentMembers.length > 1 && (
            <div className="text-center p-4 rounded-2xl bg-violet-50/60 border border-violet-200">
              <div className="w-12 h-12 rounded-2xl bg-violet-600 text-white font-black text-xl flex items-center justify-center mx-auto mb-2 shadow-xs">
                {mom?.avatar || mom?.name?.charAt(0) || 'P'}
              </div>
              <div className="font-extrabold text-sm sm:text-base text-slate-900">
                {mom?.name}
              </div>
              <div className="text-2xl sm:text-4xl font-black text-violet-600 mt-1">
                {momPercent}%
              </div>
              <div className="text-xs text-slate-500 mt-1 font-semibold">
                {momTasks.length} {scope === 'routines' ? 'routines' : 'tasks'} ({momWeighted} dedication points)
              </div>
              <div className="flex items-center justify-center gap-2 mt-2 text-[10px] font-bold text-slate-600">
                <span className="flex items-center gap-0.5 text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-md">
                  <Flame className="w-2.5 h-2.5 fill-amber-600" /> {momHighCount} High
                </span>
                <span className="flex items-center gap-0.5 text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded-md">
                  <Zap className="w-2.5 h-2.5" /> {momLowCount} Standard
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Visual Dual Progress Bar (If 2 parents) */}
        {parentMembers.length > 1 && (
          <div className="relative pt-2 pb-6">
            <div className="h-6 w-full bg-slate-100 rounded-full overflow-hidden flex shadow-inner p-1">
              <div
                style={{ width: `${dadPercent}%` }}
                className="h-full bg-gradient-to-r from-teal-500 to-teal-600 rounded-l-full transition-all duration-700 flex items-center justify-end pr-2 text-[10px] text-white font-extrabold"
              >
                {dadPercent > 15 ? `${dadPercent}%` : ''}
              </div>
              <div
                style={{ width: `${momPercent}%` }}
                className="h-full bg-gradient-to-r from-violet-500 to-purple-600 rounded-r-full transition-all duration-700 flex items-center justify-start pl-2 text-[10px] text-white font-extrabold"
              >
                {momPercent > 15 ? `${momPercent}%` : ''}
              </div>
            </div>

            {/* 50% Center Marker */}
            <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none">
              <div className="w-0.5 h-10 bg-slate-400/60 rounded-full" />
              <span className="text-[10px] font-bold text-slate-400 mt-0.5">50% Ideal Target</span>
            </div>
          </div>
        )}
      </div>

      {/* Breakdown by Category */}
      {categories.length > 0 && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs">
          <h3 className="font-extrabold text-base text-slate-900 mb-1">
            Dedication by Category
          </h3>
          <p className="text-xs text-slate-500 mb-6">
            Weighted workload breakdown across family categories and household duties.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categoryStats.map((item) => (
              <div
                key={item.category.id}
                className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <div className="flex items-center gap-2 text-slate-800">
                    {item.category.icon ? (
                      <span className="text-xs font-bold text-slate-500">{item.category.icon}</span>
                    ) : null}
                    <span>{item.category.name}</span>
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500">
                    <span className="text-teal-700 font-bold">{dad?.name?.split(' ')[0]}: {item.dadScore} pts</span>
                    {parentMembers.length > 1 && (
                      <>
                        <span className="mx-1.5">•</span>
                        <span className="text-violet-700 font-bold">{mom?.name?.split(' ')[0]}: {item.momScore} pts</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Dual bar in Teal & Violet */}
                {parentMembers.length > 1 ? (
                  <div className="h-3 w-full bg-slate-200/70 rounded-full overflow-hidden flex">
                    <div
                      style={{ width: `${item.dadPercent}%` }}
                      className="h-full bg-teal-500 transition-all duration-500"
                      title={`${dad?.name}: ${item.dadPercent}%`}
                    />
                    <div
                      style={{ width: `${item.momPercent}%` }}
                      className="h-full bg-violet-500 transition-all duration-500"
                      title={`${mom?.name}: ${item.momPercent}%`}
                    />
                  </div>
                ) : (
                  <div className="h-3 w-full bg-slate-200/70 rounded-full overflow-hidden flex">
                    <div
                      style={{ width: '100%' }}
                      className="h-full bg-teal-500 transition-all duration-500"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Color Legend */}
          <div className="flex items-center justify-center gap-6 mt-6 pt-4 border-t border-slate-100 text-xs font-bold">
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-md bg-teal-500" />
              <span className="text-slate-800">{dad?.name}</span>
            </div>
            {parentMembers.length > 1 && (
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-md bg-violet-500" />
                <span className="text-slate-800">{mom?.name}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
