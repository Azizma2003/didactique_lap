import { useEffect, useState } from 'react';
import { StudentReportView } from '../components/StudentReportView';
import { api } from '../services/api';
import type { LearnerState } from '../types';

interface ReportPageProps {
  isDark: boolean;
  learnerState: LearnerState;
  onStateUpdate: (state: LearnerState) => void;
}

export function ReportPage({ isDark, learnerState, onStateUpdate }: ReportPageProps) {
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!learnerState.report) {
      setRefreshing(true);
      api
        .generateReport(learnerState.learner.id)
        .then((res) => onStateUpdate(res.state))
        .catch(() => undefined)
        .finally(() => setRefreshing(false));
    }
  }, [learnerState.learner.id, learnerState.report, onStateUpdate]);

  const handleRegenerate = async () => {
    setRefreshing(true);
    try {
      const res = await api.generateReport(learnerState.learner.id);
      onStateUpdate(res.state);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <StudentReportView
      isDark={isDark}
      learnerState={learnerState}
      viewerRole="student"
      refreshing={refreshing}
      onRefresh={handleRegenerate}
    />
  );
}
