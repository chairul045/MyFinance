import React from 'react';
import { getDashboardData } from '@/actions/dashboard';
import { getCategories } from '@/actions/accounts';
import { getJakartaMonthYear } from '@/lib/finance-calc';
import { DashboardClient } from '@/components/fintrack/DashboardClient';

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: { month?: string; year?: string };
}) {
  const current = getJakartaMonthYear();
  const month = Number(searchParams.month) || current.month;
  const year = Number(searchParams.year) || current.year;

  const [data, categories] = await Promise.all([
    getDashboardData(month, year),
    getCategories(),
  ]);

  if (!data) {
    return null;
  }

  return <DashboardClient data={data} categories={categories} month={month} year={year} />;
}
