import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import type {
    AnalysisFeedback,
    AnalysisMetric,
    SessionDetails,
    SessionLap,
} from '../../interfaces/Session';
import { formatLapTime } from '../../utilities/time';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';

type SectorKey = 'sector1Time' | 'sector2Time' | 'sector3Time';
type FeedbackCategory = 'strength' | 'weakness' | 'time-loss' | 'tip' | 'other';

interface FeedbackGroup {
    key: FeedbackCategory;
    title: string;
    icon: string;
    items: AnalysisFeedback[];
}

interface ChartPoint {
    x: number;
    y: number;
    lapNumber: number;
    label: string;
    isFastest: boolean;
    isValid: boolean;
}

interface ChartTick {
    y: number;
    label: string;
}

interface LapChart {
    points: ChartPoint[];
    linePoints: string;
    ticks: ChartTick[];
}

@Component({
    selector: 'app-session-card',
    imports: [MatButtonModule, MatDialogModule, MatIconModule],
    templateUrl: './session-card.html',
    styleUrl: './session-card.scss',
})
export class SessionCard {
    private readonly dialog = inject(MatDialog);
    private readonly numberFormatter = new Intl.NumberFormat(undefined, {
        maximumFractionDigits: 2,
    });

    @Input() session!: SessionDetails;
    @Input() isOwnSession = false;

    @Output() toggleVisibility = new EventEmitter<void>();
    @Output() deleteAction = new EventEmitter<void>();

    /** The viewBox attribute for the lap chart SVG element. */
    protected readonly chartViewBox = '0 0 1000 360';

    protected get orderedLaps(): SessionLap[] {
        return [...this.session.laps].sort((first, second) => first.lapNumber - second.lapNumber);
    }

    protected get bestLapTime(): string {
        const fastestLapTime = this.fastestLapTime;
        return fastestLapTime === null ? '-' : formatLapTime(fastestLapTime);
    }

    protected get averageLapTime(): string {
        const lapTimes = this.orderedLaps
            .map(({ lapTime }) => lapTime)
            .filter((lapTime) => this.isUsableTime(lapTime));

        if (lapTimes.length === 0) {
            return '-';
        }

        const average = lapTimes.reduce((total, lapTime) => total + lapTime, 0) / lapTimes.length;

        return formatLapTime(average);
    }

    protected get validLapCount(): number {
        return this.session.laps.filter(({ isValid }) => isValid).length;
    }

    protected get chart(): LapChart {
        const chartWidth = 1000;
        const chartHeight = 360;
        // margins for the chart within the SVG element
        const left = 92;
        const right = 28;
        const top = 24;
        const bottom = 54;
        const plotWidth = chartWidth - left - right;
        const plotHeight = chartHeight - top - bottom;

        const laps = this.orderedLaps.filter(({ lapTime }) => this.isUsableTime(lapTime));
        if (laps.length === 0) {
            return { points: [], linePoints: '', ticks: [] };
        }

        const lapTimes = laps.map(({ lapTime }) => lapTime);
        const minimum = Math.min(...lapTimes);
        const maximum = Math.max(...lapTimes);
        const spread = maximum - minimum;
        const padding =
            spread === 0 ? Math.max(minimum * 0.005, 500) : Math.max(spread * 0.12, 250);
        const lowerBound = Math.max(0, minimum - padding);
        const upperBound = maximum + padding;
        const range = upperBound - lowerBound || 1;

        const points = laps.map((lap, index): ChartPoint => {
            const x =
                laps.length === 1
                    ? left + plotWidth / 2
                    : left + (index / (laps.length - 1)) * plotWidth;
            const y = top + ((upperBound - lap.lapTime) / range) * plotHeight;

            return {
                x: this.roundCoordinate(x),
                y: this.roundCoordinate(y),
                lapNumber: lap.lapNumber,
                label: `Lap ${lap.lapNumber}: ${formatLapTime(lap.lapTime)}${lap.isValid ? '' : ', invalid'}`,
                isFastest: lap.isValid && lap.lapTime === this.fastestLapTime,
                isValid: lap.isValid,
            };
        });

        /** Generate chart ticks for the Y-axis, which represent lap times at evenly spaced intervals. */
        const ticks = Array.from({ length: 5 }, (_, index): ChartTick => {
            const ratio = index / 4;
            return {
                y: this.roundCoordinate(top + ratio * plotHeight),
                label: formatLapTime(upperBound - ratio * range),
            };
        });

        return {
            points,
            linePoints: points.map(({ x, y }) => `${x},${y}`).join(' '),
            ticks,
        };
    }

    protected get feedbackGroups(): FeedbackGroup[] {
        const groups: FeedbackGroup[] = [
            { key: 'strength', title: 'Strengths', icon: 'emoji_events', items: [] },
            { key: 'weakness', title: 'Weaknesses', icon: 'thumb_down', items: [] },
            { key: 'time-loss', title: 'Time Loss Areas', icon: 'warning_amber', items: [] },
            { key: 'tip', title: 'Tips', icon: 'lightbulb', items: [] },
        ];
        const otherItems: AnalysisFeedback[] = [];

        for (const feedback of this.session.analysisFeedback) {
            const category = this.normalizeFeedbackType(feedback.feedback_type);
            const group = groups.find(({ key }) => key === category);

            if (group) {
                group.items.push(feedback);
            } else {
                otherItems.push(feedback);
            }
        }

        if (otherItems.length > 0) {
            groups.push({
                key: 'other',
                title: 'Other Feedback',
                icon: 'notes',
                items: otherItems,
            });
        }

        return groups;
    }

    protected get analysisEmptyMessage(): string {
        const status = this.session.analysisStatus.trim().toLowerCase();

        if (['pending', 'queued', 'processing', 'in_progress'].includes(status)) {
            return 'Session analysis is being generated.';
        }

        if (['failed', 'error'].includes(status)) {
            return 'Session analysis could not be generated.';
        }

        return 'No analysis data is available for this session.';
    }

    protected formatTime(value: number): string {
        return formatLapTime(value);
    }

    protected getMetricLabel(metric: AnalysisMetric): string {
        return this.intoHumanReadable(metric.metrics_type);
    }

    protected formatMetricValue(value: number): string {
        return Number.isFinite(value) ? this.numberFormatter.format(value) : '-';
    }

    protected getMetricDetail(metric: AnalysisMetric): string | null {
        if (metric.raw_value === null || !Number.isFinite(metric.raw_value)) {
            return null;
        }

        const unit = metric.unit?.trim();
        return `${this.numberFormatter.format(metric.raw_value)}${unit ? ` ${unit}` : ''}`;
    }

    protected formatConfidence(confidence: number): string {
        if (!Number.isFinite(confidence)) {
            return 'Unknown confidence';
        }

        const percentage = Math.abs(confidence) <= 1 ? confidence * 100 : confidence;
        return `${this.numberFormatter.format(percentage)}% confidence`;
    }

    protected formatTimeLoss(value: number): string {
        return `${this.numberFormatter.format(value)}s estimated loss`;
    }

    protected isFastestLap(lap: SessionLap): boolean {
        return lap.isValid && this.fastestLapTime !== null && lap.lapTime === this.fastestLapTime;
    }

    protected isFastestSector(lap: SessionLap, key: SectorKey): boolean {
        const fastestSector = this.getFastestSectorTime(key);
        return lap.isValid && fastestSector !== null && lap[key] === fastestSector;
    }

    protected toggleSessionVisibility(): void {
        const dialogRef = this.dialog.open(ConfirmDialog, {
            panelClass: 'confirm-dialog-panel',
        });

        dialogRef.componentRef?.setInput('title', 'Change session visibility');
        dialogRef.componentRef?.setInput(
            'description',
            `Are you sure you want to make this session ${this.session.isPublic ? 'private' : 'public'}? ${
                this.session.isPublic
                    ? 'Other users will no longer be able to view its details and analysis.'
                    : 'It will be visible to everyone across the app.'
            }`,
        );
        dialogRef.componentRef?.setInput('cancelButtonTitle', 'Cancel');
        dialogRef.componentRef?.setInput('confirmButtonTitle', 'Change');

        dialogRef.afterClosed().subscribe((confirmed: boolean | undefined) => {
            if (confirmed) {
                this.toggleVisibility.emit();
            }
        });
    }

    protected deleteSession(): void {
        const dialogRef = this.dialog.open(ConfirmDialog, {
            panelClass: 'confirm-dialog-panel',
        });

        dialogRef.componentRef?.setInput('title', 'Delete session');
        dialogRef.componentRef?.setInput(
            'description',
            `Are you sure you want to delete the ${this.session.trackDisplayName} session? This action cannot be undone.`,
        );
        dialogRef.componentRef?.setInput('cancelButtonTitle', 'Cancel');
        dialogRef.componentRef?.setInput('confirmButtonTitle', 'Delete');

        dialogRef.afterClosed().subscribe((confirmed: boolean | undefined) => {
            if (confirmed) {
                this.deleteAction.emit();
            }
        });
    }

    /** Returns the fastest lap time among all valid laps, or null if no valid times exist. */
    private get fastestLapTime(): number | null {
        const lapTimes = this.session.laps
            .filter(({ isValid }) => isValid)
            .map(({ lapTime }) => lapTime)
            .filter((lapTime) => this.isUsableTime(lapTime));

        return lapTimes.length > 0 ? Math.min(...lapTimes) : null;
    }

    /** Returns the fastest sector time for the given sector key, or null if no valid times exist. */
    private getFastestSectorTime(key: SectorKey): number | null {
        const sectorTimes = this.session.laps
            .filter(({ isValid }) => isValid)
            .map((lap) => lap[key])
            .filter((sectorTime) => this.isUsableTime(sectorTime));

        return sectorTimes.length > 0 ? Math.min(...sectorTimes) : null;
    }

    /** Returns a normalized feedback category based on the input category string. */
    private normalizeFeedbackType(value: string): FeedbackCategory {
        const normalized = value
            .trim()
            .toLowerCase()
            .replaceAll(/[\s_]+/g, '-');

        if (['strength', 'strengths'].includes(normalized)) {
            return 'strength';
        }
        if (['weakness', 'weaknesses'].includes(normalized)) {
            return 'weakness';
        }
        if (['time-loss', 'time-loss-area', 'time-loss-areas'].includes(normalized)) {
            return 'time-loss';
        }
        if (['tip', 'tips', 'recommendation', 'recommendations'].includes(normalized)) {
            return 'tip';
        }

        return 'other';
    }

    /** Converts a string value into a more human-readable format. */
    private intoHumanReadable(value: string): string {
        return value
            .trim()
            .replaceAll(/[_-]+/g, ' ')
            .replaceAll(/\b\w/g, (character) => character.toUpperCase());
    }

    /** Checks if a given time value is usable (finite and greater than zero). */
    private isUsableTime(value: number): boolean {
        return Number.isFinite(value) && value > 0;
    }

    private roundCoordinate(value: number): number {
        return Math.round(value * 100) / 100;
    }
}
