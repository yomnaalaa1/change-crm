import { BackLink } from '@/components/back-link';
import { AddMemberContent } from '@/features/members/add-member-content';

export default function AddMemberPage() {
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <BackLink fallbackHref="/members">Back</BackLink>
      <h1 className="text-2xl font-extrabold text-ink">Add member</h1>
      <AddMemberContent />
    </div>
  );
}
