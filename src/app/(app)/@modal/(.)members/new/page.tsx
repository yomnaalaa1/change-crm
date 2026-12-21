import { RouteModal } from '@/components/route-modal';
import { AddMemberContent } from '@/features/members/add-member-content';

/** Add member as a dialog when opened from inside the app. A direct visit gets the full page. */
export default function AddMemberModal() {
  return (
    <RouteModal title="Add member">
      <AddMemberContent />
    </RouteModal>
  );
}
