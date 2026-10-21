export interface SessionWithLaps {
    id: string;
    userId: string;
    username: string;
    gameId: string;
    layoutId: string;
    carId: string;
    status: string;
    length: number;
    sessionType: string;
    isOnline: boolean;
    startedAt: string;
    endedAt: string;
    conditions: string;
    averageTemperature: number;
    analysisStatus: string;
    analysisGeneratedAt: string | null;
    referenceLapId: string | null;
    analysisMetrics: AnalysisMetric[];
    analysisFeedback: AnalysisFeedback[];
    metadataHash: string;
    isPublic: boolean;

    laps: SessionLap[];
}

export interface SessionListItem extends SessionWithLaps {
    gameName: string;
    gameAbbreviation: string;
    trackName: string;
    trackDisplayName: string;
    trackCountry: string;
    layoutName: string;
    carName: string;
    lengthLabel: string;
    lapCount: number;
    sessionModeLabel: string;
    conditionsName: string;
    conditionsIcon: string;
    endedAtLabel: string;
}

export interface SessionDetails extends SessionListItem {
    startedAtLabel: string;
    analysisGeneratedAtLabel: string | null;
    averageTemperatureLabel: string;
}

export interface SessionLap {
    id: string;
    lapNumber: number;
    lapTime: number;
    sector1Time: number;
    sector2Time: number;
    sector3Time: number;
    isValid: boolean;
    setupId: string | null;
    trackConditions: string;
    weather: string;
    airTemperature: number;
    trackTemperature: number;
    gripLevel: string;
    rubberLevel: number;
    windSpeed: number;
    windDirection: string;
}

export interface AnalysisMetric {
    metrics_type: string;
    value: number;
    raw_value: number | null;
    unit: string | null;
    confidence: number;
    sample_count: number;
}

export interface AnalysisFeedback {
    feedback_type: string;
    message: string;
    corner: number | null;
    severity: string | null;
    confidence: number;
    estimated_time_loss: number | null;
    evidence: string | null;
    supporting_lap_ids: string[];
    track_position_start: number | null;
    track_position_end: number | null;
}

export interface SessionVisibilityResponse {
    id: string;
    isPublic: boolean;
}

export interface SessionDeleteResponse {
    results: {
        id: string;
        status: 'deleted';
    }[];
}
