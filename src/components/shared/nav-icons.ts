'use client';

import type { ComponentType } from 'react';
import {
  HiOutlineArchiveBox,
  HiOutlineChartBarSquare,
  HiOutlineClipboardDocumentList,
  HiOutlineSparkles,
  HiOutlineGlobeAlt,
} from 'react-icons/hi2';
import type { NavItem } from '@/lib/utils/navigation';

export const NAV_ICONS: Record<NavItem['iconKey'], ComponentType<{ className?: string }>> = {
  dashboard: HiOutlineChartBarSquare,
  inventory: HiOutlineArchiveBox,
  orders: HiOutlineClipboardDocumentList,
  assistant: HiOutlineSparkles,
  brand: HiOutlineGlobeAlt,
};
