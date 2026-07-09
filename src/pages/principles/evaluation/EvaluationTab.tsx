import { EvaluationBasics } from './EvaluationBasics';
import { EvaluationMetricCards } from './EvaluationMetricCards';
import { EvaluationScoreExample } from './EvaluationScoreExample';
import { EvaluationTroubleshooting } from './EvaluationTroubleshooting';
import { GoldenTestSetCard } from './GoldenTestSetCard';

export function EvaluationTab() {
  return (
    <div className="space-y-6">
      <EvaluationBasics />
      <EvaluationMetricCards />
      <EvaluationScoreExample />
      <GoldenTestSetCard />
      <EvaluationTroubleshooting />
    </div>
  );
}
