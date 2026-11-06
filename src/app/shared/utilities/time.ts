const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'short',
    timeStyle: 'medium',
});

export const getTimestamp = (value: string): number => {
    const timestamp = Date.parse(value);
    return Number.isNaN(timestamp) ? Number.NEGATIVE_INFINITY : timestamp;
};

export const formatTimestamp = (value: string): string => {
    const timestamp = getTimestamp(value);
    return timestamp === Number.NEGATIVE_INFINITY ? 'Unknown' : dateTimeFormatter.format(timestamp);
};

export const formatDuration = (milliseconds: number): string => {
    if (!Number.isFinite(milliseconds) || milliseconds < 0) {
        return 'Unknown';
    }

    const totalSeconds = Math.floor(milliseconds / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return [hours, minutes, seconds].map((value) => value.toString().padStart(2, '0')).join(':');
};

export const formatLapTime = (milliseconds: number): string => {
    if (!Number.isFinite(milliseconds) || milliseconds < 0) {
        return '-';
    }

    const roundedMilliseconds = Math.round(milliseconds);
    const minutes = Math.floor(roundedMilliseconds / 60000);
    const seconds = Math.floor((roundedMilliseconds % 60000) / 1000);
    const remainder = roundedMilliseconds % 1000;
    const secondsLabel = seconds.toString().padStart(minutes > 0 ? 2 : 1, '0');
    const timeLabel = `${secondsLabel}.${remainder.toString().padStart(3, '0')}`;

    return minutes > 0 ? `${minutes}:${timeLabel}` : timeLabel;
};
