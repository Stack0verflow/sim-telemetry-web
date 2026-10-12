import { sortByName } from './collection';

export const ALL_FILTER_VALUE = 'All';
export const NOT_SPECIFIED_VALUE = 'Not specified';
export const MOBILE_FILTER_BREAKPOINT = '(max-width: 700px)';

export const getFilterOptions = <T>(items: readonly T[], getValue: (item: T) => string): string[] =>
    [...new Set(items.map(getValue))].sort(sortByName);
