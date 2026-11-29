import { Droplets } from 'lucide-react';
import { Card } from '../../shared/components/Card';
import { TextLink } from '../../shared/components/TextLink';

/** A gentle nudge to drink water (intake is not logged). */
export const WaterReminder = () => (
  <Card icon={<Droplets />} tone="sky" title="Drink water" subtitle="Small sips all day beat a lot at once">
    <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
      <li>Keep a bottle within reach and refill it a few times a day.</li>
      <li>Have a glass with every meal and after exercise.</li>
      <li>Pale yellow urine is a good sign you are drinking enough.</li>
    </ul>
    <TextLink to="/diet-guide" className="mt-2 inline-block text-xs">
      Water and weight loss →
    </TextLink>
  </Card>
);
