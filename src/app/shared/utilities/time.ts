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
