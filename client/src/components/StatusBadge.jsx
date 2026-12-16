// Colour-coded pill for bike status (Available / Rented / Damaged / ...) and condition.
const TONES = {
  Available: 'good', Excellent: 'good', Good: 'good',
  Rented: 'info', Fair: 'warn',
  'Under Maintenance': 'warn', 'Needs Service': 'warn',
  Damaged: 'bad', Inactive: 'muted',
};

export default function StatusBadge({ value }) {
  if (!value) return null;
  return <span className={`badge badge-${TONES[value] || 'muted'}`}>{value}</span>;
}
