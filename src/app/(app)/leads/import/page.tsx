import { BackLink } from '@/components/back-link';
import { importLeadsAction, previewImportAction } from '@/features/leads/import/actions';
import { ImportLeadsForm } from '@/features/leads/import/import-form';

export default function ImportLeadsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <BackLink fallbackHref="/leads">Back</BackLink>
      <h1 className="text-2xl font-extrabold text-ink">Import leads</h1>
      <p className="text-sm font-medium text-ink-muted">
        Paste phone numbers, one per line (a name before the number is optional), or choose a CSV
        file. You see what will happen before anything is saved. Numbers that are already leads or
        members are skipped.
      </p>
      <ImportLeadsForm previewAction={previewImportAction} importAction={importLeadsAction} />
    </div>
  );
}
