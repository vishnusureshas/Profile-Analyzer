import { fireEvent, render, screen } from '@testing-library/react-native';

import { AppButton } from '../AppButton';
import { FactorRow } from '../FactorRow';
import { FeedbackList } from '../FeedbackList';
import { ImprovementList } from '../ImprovementList';
import { LoadingState } from '../LoadingState';
import { ScoreCard } from '../ScoreCard';
import { VerdictBadge } from '../VerdictBadge';

describe('VerdictBadge', () => {
  it('shows a readable label for the verdict', async () => {
    await render(<VerdictBadge verdict="needs_improvement" />);

    expect(screen.getByText('Needs improvement')).toBeTruthy();
    expect(
      screen.getByLabelText('Suitability verdict: Needs improvement')
    ).toBeTruthy();
  });
});

describe('ScoreCard', () => {
  it('shows the score out of 10 and the verdict', async () => {
    await render(<ScoreCard score={8.24} verdict="suitable" />);

    expect(screen.getByText('8.2')).toBeTruthy();
    expect(screen.getByText('/ 10')).toBeTruthy();
    expect(screen.getByText('Suitable')).toBeTruthy();
    expect(screen.getByLabelText('8.2 out of 10')).toBeTruthy();
  });
});

describe('FactorRow', () => {
  it('shows the factor label, score, and weight', async () => {
    await render(<FactorRow factorKey="lighting" score={7} />);

    expect(screen.getByText('Lighting')).toBeTruthy();
    expect(screen.getByLabelText('Lighting: 7.0 out of 10')).toBeTruthy();
    expect(screen.getByText('20% weight')).toBeTruthy();
  });
});

describe('ImprovementList', () => {
  it('renders numbered suggestions', async () => {
    await render(
      <ImprovementList
        items={['Use softer light.', 'Simplify the background.']}
      />
    );

    expect(screen.getByText('Use softer light.')).toBeTruthy();
    expect(screen.getByText('Simplify the background.')).toBeTruthy();
    expect(screen.getByText('1')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
  });

  it('shows an empty state when there are no suggestions', async () => {
    await render(<ImprovementList items={[]} />);

    expect(screen.getByText('No specific suggestions.')).toBeTruthy();
  });
});

describe('FeedbackList', () => {
  it('shows the empty message when no items exist', async () => {
    await render(
      <FeedbackList
        items={[]}
        tone="success"
        emptyText="No strengths noted."
      />
    );

    expect(screen.getByText('No strengths noted.')).toBeTruthy();
  });
});

describe('LoadingState', () => {
  it('announces that analysis is in progress', async () => {
    await render(<LoadingState />);

    expect(screen.getByText('Analysing your photo…')).toBeTruthy();
    expect(screen.getByLabelText('Analysing your photo')).toBeTruthy();
  });
});

describe('AppButton', () => {
  it('calls onPress when enabled', async () => {
    const onPress = jest.fn();
    await render(<AppButton label="Analyse Photo" onPress={onPress} />);

    await fireEvent.press(
      screen.getByRole('button', { name: 'Analyse Photo' })
    );

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', async () => {
    const onPress = jest.fn();
    await render(
      <AppButton label="Analyse Photo" onPress={onPress} disabled />
    );

    await fireEvent.press(
      screen.getByRole('button', { name: 'Analyse Photo' })
    );

    expect(onPress).not.toHaveBeenCalled();
  });
});
