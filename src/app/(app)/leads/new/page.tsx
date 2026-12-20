import { BackLink } from '@/components/back-link';
import { createLeadAction } from '@/features/leads/actions';
import { AddLeadForm } from '@/features/leads/add-lead-form';

export default function NewLeadPage() {
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <BackLink fallbackHref="/leads">Back</BackLink>
      <h1 className="text-2xl font-extrabold text-ink">Add lead</h1>
      <AddLeadForm action={createLeadAction} />
    </div>
  );
}
