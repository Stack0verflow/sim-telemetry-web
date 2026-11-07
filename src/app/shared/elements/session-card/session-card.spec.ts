import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import type { SessionDetails, SessionLap } from '../../interfaces/Session';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';
import { SessionCard } from './session-card';

/**
 * Creates a `SessionLap` object with default values and optional overrides.
 */
const makeLap = (overrides: Partial<SessionLap> = {}): SessionLap => ({
    id: 'lap-1',
    lapNumber: 1,
    lapTime: 96797,
    sector1Time: 24830,
    sector2Time: 42197,
    sector3Time: 29770,
    isValid: true,
    setupId: null,
    trackConditions: 'dry',
    weather: 'clear',
    airTemperature: 22,
    trackTemperature: 31,
    gripLevel: 'optimum',
    rubberLevel: 1,
    windSpeed: 2,
    windDirection: 'n',
    ...overrides,
});

/**
 * Creates a `SessionDetails` object with default values and optional overrides.
 */
const makeSession = (overrides: Partial<SessionDetails> = {}): SessionDetails => ({
    id: 'session-a',
    userId: 'user-a',
    username: 'Driver A',
    gameId: 'game-a',
    layoutId: 'layout-a',
    carId: 'car-a',
    status: 'completed',
    length: 420000,
    sessionType: 'practice',
    isOnline: false,
    startedAt: '2026-10-01T09:30:00.000Z',
    endedAt: '2026-10-01T10:00:00.000Z',
    conditions: 'dry',
    averageTemperature: 25,
    analysisStatus: 'completed',
    analysisGeneratedAt: '2026-10-01T10:01:00.000Z',
    referenceLapId: 'lap-3',
    analysisMetrics: [
        {
            metrics_type: 'steering_smoothness',
            value: 69,
            raw_value: 7.758,
            unit: 'corrections/km',
            confidence: 0.86,
            sample_count: 2,
        },
    ],
    analysisFeedback: [
        {
            feedback_type: 'strength',
            message: 'Throttle application is smooth.',
            corner: null,
            severity: null,
            confidence: 0.95,
            estimated_time_loss: null,
            evidence: 'Based on two valid laps.',
            supporting_lap_ids: ['lap-1', 'lap-3'],
            track_position_start: null,
            track_position_end: null,
        },
        {
            feedback_type: 'recommendation',
            message: 'Carry more speed through Turn 3.',
            corner: 3,
            severity: 'medium',
            confidence: 82,
            estimated_time_loss: 0.37,
            evidence: 'Minimum speed is below the reference lap.',
            supporting_lap_ids: ['lap-1'],
            track_position_start: 0.2,
            track_position_end: 0.3,
        },
    ],
    metadataHash: 'hash-a',
    isPublic: true,
    laps: [
        makeLap(),
        makeLap({
            id: 'lap-2',
            lapNumber: 2,
            lapTime: 97162,
            sector1Time: 24042,
            sector2Time: 43345,
            sector3Time: 29775,
            isValid: false,
        }),
        makeLap({
            id: 'lap-3',
            lapNumber: 3,
            lapTime: 95312,
            sector1Time: 23970,
            sector2Time: 41720,
            sector3Time: 29622,
        }),
    ],
    gameName: 'Game Alpha',
    gameAbbreviation: 'ga',
    trackName: 'Track Alpha',
    trackDisplayName: 'Track Alpha',
    trackCountry: 'united_states',
    layoutName: 'GP',
    carName: 'Car Alpha',
    lengthLabel: '00:07:00',
    lapCount: 3,
    sessionModeLabel: 'Offline Practice',
    conditionsName: 'dry',
    conditionsIcon: 'sunny',
    endedAtLabel: '10/1/26, 10:00:00 AM',
    startedAtLabel: '10/1/26, 9:30:00 AM',
    analysisGeneratedAtLabel: '10/1/26, 10:01:00 AM',
    averageTemperatureLabel: '25 °C',
    ...overrides,
});

describe('SessionCard', () => {
    let component: SessionCard;
    let fixture: ComponentFixture<SessionCard>;
    let dialog: jasmine.SpyObj<MatDialog>;
    let setInput: jasmine.Spy;

    beforeEach(async () => {
        dialog = jasmine.createSpyObj<MatDialog>('MatDialog', ['open']);
        setInput = jasmine.createSpy('setInput');
        dialog.open.and.returnValue({
            componentRef: { setInput },
            afterClosed: () => of(true),
        } as never);

        TestBed.configureTestingModule({
            imports: [SessionCard],
        });
        TestBed.overrideProvider(MatDialog, { useValue: dialog });
        await TestBed.compileComponents();
    });

    function createComponent(session = makeSession(), isOwnSession = true): void {
        fixture = TestBed.createComponent(SessionCard);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('session', session);
        fixture.componentRef.setInput('isOwnSession', isOwnSession);
        fixture.detectChanges();
    }

    it('renders summary values using all laps for average and valid laps for best', () => {
        createComponent();

        const summaryValues = Array.from(
            (fixture.nativeElement as HTMLElement).querySelectorAll('.summary-tile > p'),
            (element) => element.textContent?.trim(),
        );

        expect(summaryValues).toEqual(['1:35.312', '1:36.424', '3', '2']);
    });

    it('renders the lap chart and distinguishes fastest and invalid laps', () => {
        createComponent();

        const host = fixture.nativeElement as HTMLElement;
        expect(host.querySelectorAll('.chart-point').length).toBe(3);
        expect(host.querySelectorAll('.chart-point.fastest').length).toBe(1);
        expect(host.querySelectorAll('.chart-point.invalid').length).toBe(1);
        expect(host.querySelector('.chart-point.fastest')?.getAttribute('aria-label')).toContain(
            'Lap 3: 1:35.312',
        );
    });

    it('marks the fastest valid lap row and sector values in purple', () => {
        createComponent();

        const host = fixture.nativeElement as HTMLElement;
        const fastestRow = host.querySelector('.fastest-lap-row');

        expect(host.querySelectorAll('tbody tr').length).toBe(3);
        expect(fastestRow?.textContent).toContain('3');
        expect(fastestRow?.querySelectorAll('.fastest-time').length).toBe(4);
        expect(host.querySelectorAll('.invalid-lap-row').length).toBe(1);
        expect(host.querySelector('.invalid-badge')?.textContent).toContain('Invalid');
    });

    it('does not create record markers when the session has no valid laps', () => {
        const session = makeSession({
            laps: makeSession().laps.map((lap) => ({ ...lap, isValid: false })),
        });
        createComponent(session);

        const host = fixture.nativeElement as HTMLElement;
        const summaryValues = Array.from(host.querySelectorAll('.summary-tile > p'), (element) =>
            element.textContent?.trim(),
        );

        expect(summaryValues[0]).toBe('-');
        expect(summaryValues[1]).toBe('1:36.424');
        expect(summaryValues[3]).toBe('0');
        expect(host.querySelectorAll('.chart-point.fastest').length).toBe(0);
        expect(host.querySelectorAll('.fastest-lap-row').length).toBe(0);
        expect(host.querySelectorAll('.fastest-time').length).toBe(0);
    });

    it('marks every exact valid tie as fastest', () => {
        const tiedLaps = [
            makeLap({ id: 'lap-a', lapNumber: 1, lapTime: 95000 }),
            makeLap({ id: 'lap-b', lapNumber: 2, lapTime: 95000 }),
        ];
        createComponent(makeSession({ laps: tiedLaps, lapCount: tiedLaps.length }));

        const host = fixture.nativeElement as HTMLElement;
        expect(host.querySelectorAll('.fastest-lap-row').length).toBe(2);
        expect(host.querySelectorAll('.chart-point.fastest').length).toBe(2);
        expect(host.querySelectorAll('.fastest-time').length).toBe(8);
    });

    it('builds finite chart coordinates for a single lap', () => {
        createComponent(makeSession({ laps: [makeLap()], lapCount: 1 }));

        const chart = component['chart'];
        expect(chart.points.length).toBe(1);
        expect(Number.isFinite(chart.points[0].x)).toBeTrue();
        expect(Number.isFinite(chart.points[0].y)).toBeTrue();
        expect(chart.ticks.every(({ y }) => Number.isFinite(y))).toBeTrue();
    });

    it('returns empty summary and chart data when no lap has a usable time', () => {
        createComponent(
            makeSession({
                laps: [makeLap({ lapTime: Number.NaN })],
                lapCount: 1,
            }),
        );

        expect(component['averageLapTime']).toBe('-');
        expect(component['chart']).toEqual({ points: [], linePoints: '', ticks: [] });
    });

    it('renders metric details and normalizes feedback categories', () => {
        const session = makeSession({
            analysisFeedback: [
                ...makeSession().analysisFeedback,
                {
                    feedback_type: 'unexpected_category',
                    message: 'Additional observation.',
                    corner: null,
                    severity: null,
                    confidence: 0.5,
                    estimated_time_loss: null,
                    evidence: null,
                    supporting_lap_ids: [],
                    track_position_start: null,
                    track_position_end: null,
                },
            ],
        });
        createComponent(session);

        const host = fixture.nativeElement as HTMLElement;
        const feedbackHeadings = Array.from(host.querySelectorAll('.feedback-card h4'), (element) =>
            element.textContent?.trim(),
        );

        expect(host.textContent).toContain('Steering Smoothness');
        expect(host.querySelector('.metric-card')?.textContent).toMatch(/7[,.]76 corrections\/km/);
        expect(host.textContent).toContain('86% confidence');
        expect(feedbackHeadings).toEqual([
            'Strengths',
            'Weaknesses',
            'Time Loss Areas',
            'Tips',
            'Other Feedback',
        ]);
        expect(host.querySelector('.feedback-tip')?.textContent).toContain(
            'Carry more speed through Turn 3.',
        );
        expect(host.querySelector('.feedback-other')?.textContent).toContain(
            'Additional observation.',
        );
    });

    it('renders the analysis status when metrics and feedback are unavailable', () => {
        createComponent(
            makeSession({
                analysisStatus: 'queued',
                analysisMetrics: [],
                analysisFeedback: [],
            }),
        );

        const emptyStates = Array.from(
            (fixture.nativeElement as HTMLElement).querySelectorAll('.empty-state'),
            (element) => element.textContent?.trim(),
        );

        expect(emptyStates).toEqual([
            'Session analysis is being generated.',
            'Session analysis is being generated.',
        ]);
    });

    it('reports failed analysis and safely formats incomplete metric data', () => {
        createComponent(
            makeSession({
                analysisStatus: 'failed',
                analysisMetrics: [],
                analysisFeedback: [],
            }),
        );

        expect(component['analysisEmptyMessage']).toBe('Session analysis could not be generated.');
        expect(component['formatMetricValue'](Number.NaN)).toBe('-');
        expect(
            component['getMetricDetail']({
                metrics_type: 'test',
                value: 0,
                raw_value: null,
                unit: null,
                confidence: 0,
                sample_count: 0,
            }),
        ).toBeNull();
        expect(
            component['getMetricDetail']({
                metrics_type: 'test',
                value: 0,
                raw_value: 12,
                unit: ' ',
                confidence: 0,
                sample_count: 0,
            }),
        ).toBe('12');
        expect(component['formatConfidence'](Number.NaN)).toBe('Unknown confidence');
    });

    it('normalizes weakness and time-loss feedback categories', () => {
        createComponent();

        expect(component['normalizeFeedbackType']('Weaknesses')).toBe('weakness');
        expect(component['normalizeFeedbackType']('time loss areas')).toBe('time-loss');
    });

    it('shows owner actions only for owned sessions', () => {
        createComponent(makeSession(), false);
        expect((fixture.nativeElement as HTMLElement).querySelector('.session-actions')).toBeNull();

        fixture.componentRef.setInput('isOwnSession', true);
        fixture.detectChanges();
        expect(
            (fixture.nativeElement as HTMLElement).querySelector('.session-actions'),
        ).not.toBeNull();
    });

    it('confirms visibility and deletion before emitting actions', () => {
        createComponent();
        const toggleVisibility = spyOn(component.toggleVisibility, 'emit');
        const deleteAction = spyOn(component.deleteAction, 'emit');

        component['toggleSessionVisibility']();
        component['deleteSession']();

        expect(dialog.open).toHaveBeenCalledTimes(2);
        expect(dialog.open).toHaveBeenCalledWith(ConfirmDialog, {
            panelClass: 'confirm-dialog-panel',
        });
        expect(setInput).toHaveBeenCalledWith('title', 'Change session visibility');
        expect(setInput).toHaveBeenCalledWith(
            'description',
            jasmine.stringContaining('make this session private'),
        );
        expect(setInput).toHaveBeenCalledWith('title', 'Delete session');
        expect(toggleVisibility).toHaveBeenCalledOnceWith();
        expect(deleteAction).toHaveBeenCalledOnceWith();
    });

    it('describes the visibility change for a private session', () => {
        createComponent(makeSession({ isPublic: false }));

        component['toggleSessionVisibility']();

        expect(setInput).toHaveBeenCalledWith(
            'description',
            jasmine.stringMatching(/make this session public.*visible to everyone/),
        );
    });

    it('does not emit actions when confirmation dialogs are cancelled', () => {
        dialog.open.and.returnValue({ afterClosed: () => of(false) } as never);
        createComponent();
        const toggleVisibility = spyOn(component.toggleVisibility, 'emit');
        const deleteAction = spyOn(component.deleteAction, 'emit');

        component['toggleSessionVisibility']();
        component['deleteSession']();

        expect(toggleVisibility).not.toHaveBeenCalled();
        expect(deleteAction).not.toHaveBeenCalled();
    });
});
