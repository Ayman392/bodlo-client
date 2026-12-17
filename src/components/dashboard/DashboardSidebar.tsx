"use client";

import type { LucideIcon } from "lucide-react";

export interface DashboardTabItem<T extends string = string> {
  id: T;
  label: string;
  icon: LucideIcon;
}

interface DashboardSidebarProps<T extends string> {
  tabs: DashboardTabItem<T>[];
  activeTab: T;
  onSelect: (tab: T) => void;
}

export function DashboardSidebar<T extends string>({
  tabs,
  activeTab,
  onSelect,
}: DashboardSidebarProps<T>) {
  return (
    <aside className="lg:col-span-3">
      <nav className="flex flex-row gap-1 overflow-x-auto rounded-xl border bg-card p-2 lg:flex-col">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelect(tab.id)}
              className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

export default DashboardSidebar;
