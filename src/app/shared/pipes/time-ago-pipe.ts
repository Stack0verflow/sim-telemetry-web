import { Pipe, PipeTransform } from '@angular/core';

const MINUTE_IN_MILLISECONDS = 60000;
const HOUR_IN_MILLISECONDS = 60 * MINUTE_IN_MILLISECONDS;
const DAY_IN_MILLISECONDS = 24 * HOUR_IN_MILLISECONDS;
const MONTH_IN_MILLISECONDS = 30 * DAY_IN_MILLISECONDS;
const YEAR_IN_MILLISECONDS = 365 * DAY_IN_MILLISECONDS;

type DateInput = Date | number | string | null | undefined;

@Pipe({
    name: 'timeAgo',
})
export class TimeAgoPipe implements PipeTransform {
    transform(value: DateInput): string {
        const timestamp = this.toTimestamp(value);
        if (timestamp === null) {
            return '';
        }

        const elapsedMilliseconds = Math.max(0, Date.now() - timestamp);

        if (elapsedMilliseconds < DAY_IN_MILLISECONDS) {
            const hours = Math.floor(elapsedMilliseconds / HOUR_IN_MILLISECONDS);
            const minutes = Math.floor(
                (elapsedMilliseconds % HOUR_IN_MILLISECONDS) / MINUTE_IN_MILLISECONDS,
            );

            return `${hours}h ${minutes}m ago`;
        }

        if (elapsedMilliseconds < MONTH_IN_MILLISECONDS) {
            const days = Math.floor(elapsedMilliseconds / DAY_IN_MILLISECONDS);
            const hours = Math.floor(
                (elapsedMilliseconds % DAY_IN_MILLISECONDS) / HOUR_IN_MILLISECONDS,
            );

            return `${days}d ${hours}h ago`;
        }

        if (elapsedMilliseconds < YEAR_IN_MILLISECONDS) {
            return `${Math.floor(elapsedMilliseconds / MONTH_IN_MILLISECONDS)}mo ago`;
        }

        return `${Math.floor(elapsedMilliseconds / YEAR_IN_MILLISECONDS)}y ago`;
    }

    private toTimestamp(value: DateInput): number | null {
        if (value === null || value === undefined || value === '') {
            return null;
        }

        if (value instanceof Date) {
            const timestamp = value.getTime();
            return Number.isFinite(timestamp) ? timestamp : null;
        }

        if (typeof value === 'number') {
            return Number.isFinite(value) ? value : null;
        }

        const localDateTimestamp = this.parseDottedLocalDate(value);
        if (localDateTimestamp !== undefined) {
            return localDateTimestamp;
        }

        const timestamp = Date.parse(value);

        return Number.isFinite(timestamp) ? timestamp : null;
    }

    private parseDottedLocalDate(value: string): number | null | undefined {
        const match = value.match(
            /^\s*(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\.?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*$/,
        );
        if (!match) {
            return undefined;
        }

        const [, yearValue, monthValue, dayValue, hourValue, minuteValue, secondValue] = match;
        const year = Number(yearValue);
        const month = Number(monthValue);
        const day = Number(dayValue);
        const hour = Number(hourValue);
        const minute = Number(minuteValue);
        const second = Number(secondValue ?? 0);
        const date = new Date(year, month - 1, day, hour, minute, second);

        if (
            date.getFullYear() !== year ||
            date.getMonth() !== month - 1 ||
            date.getDate() !== day ||
            date.getHours() !== hour ||
            date.getMinutes() !== minute ||
            date.getSeconds() !== second
        ) {
            return null;
        }

        return date.getTime();
    }
}
