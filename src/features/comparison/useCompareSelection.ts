"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "wcil:compare-areas";
const CHANGE_EVENT = "wcil:compare-change";

export const MAX_COMPARE_AREAS = 3;

function readSelection(): string[] {
  try {
    const stored = window.sessionStorage.getItem(STORAGE_KEY);
    const parsed = stored ? (JSON.parse(stored) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string").slice(0, MAX_COMPARE_AREAS) : [];
  } catch {
    return [];
  }
}

function persistSelection(selection: string[]) {
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: selection }));
}

export function useCompareSelection() {
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSelectedSlugs(readSelection());
      setLoaded(true);
    }, 0);

    function handleChange(event: Event) {
      const selection = (event as CustomEvent<string[]>).detail;
      setSelectedSlugs(selection);
    }

    window.addEventListener(CHANGE_EVENT, handleChange);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(CHANGE_EVENT, handleChange);
    };
  }, []);

  const toggle = useCallback((slug: string) => {
    setSelectedSlugs((current) => {
      const next = current.includes(slug)
        ? current.filter((selected) => selected !== slug)
        : current.length < MAX_COMPARE_AREAS
          ? [...current, slug]
          : current;
      persistSelection(next);
      return next;
    });
  }, []);

  const remove = useCallback((slug: string) => {
    setSelectedSlugs((current) => {
      const next = current.filter((selected) => selected !== slug);
      persistSelection(next);
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    setSelectedSlugs([]);
    persistSelection([]);
  }, []);

  return {
    selectedSlugs,
    loaded,
    isSelected: (slug: string) => selectedSlugs.includes(slug),
    isFull: selectedSlugs.length >= MAX_COMPARE_AREAS,
    toggle,
    remove,
    clear,
  };
}
