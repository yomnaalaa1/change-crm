'use client';

import { Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { useAcademy } from '@/components/academy-provider';
import { AcademySwitch } from '@/components/academy-switch';
import { BottomNav } from '@/components/bottom-nav';
import { CallLogForm } from '@/components/call-log-form';
import { Sidebar } from '@/components/sidebar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { DaysLeftBadge } from '@/components/ui/days-left-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { IdBadge } from '@/components/ui/id-badge';
import { IdConfirmCard } from '@/components/ui/id-confirm-card';
import { PersonRow } from '@/components/ui/person-row';
import { SkeletonList } from '@/components/ui/skeleton';
import { StatTile } from '@/components/ui/stat-tile';
import { SuggestionCard } from '@/components/ui/suggestion-card';
import { Tag } from '@/components/ui/tag';
import { TargetCard } from '@/components/ui/target-card';
import { Timeline } from '@/components/ui/timeline';
import { Toast } from '@/components/ui/toast';
import { formatDateLong } from '@/lib/dates';
import { nextAcademyId } from '@/lib/ids';

interface MemberRow {
  id: string;
  name: string;
  program: 'Ladies' | 'Mixed' | 'Juniors';
  endDate: string;
  daysLeft: number;
}

const MEMBERS: readonly MemberRow[] = [
  { id: 'cf512', name: 'Marwa Samir', program: 'Ladies', endDate: '2026-12-23', daysLeft: 3 },
  { id: '10618', name: 'Omar Hassan', program: 'Mixed', endDate: '2027-01-05', daysLeft: 16 },
  { id: 'cf544', name: 'Salma Adel', program: 'Juniors', endDate: '2026-12-30', daysLeft: 10 },
];

const PROGRAM_TONES = { Ladies: 'ladies', Mixed: 'mixed', Juniors: 'juniors' } as const;

const MEMBER_COLUMNS: readonly DataTableColumn<MemberRow>[] = [
  { key: 'id', header: 'ID', cell: (row) => <IdBadge id={row.id} /> },
  { key: 'name', header: 'Name', cell: (row) => row.name },
  {
    key: 'program',
    header: 'Program',
    cell: (row) => <Tag tone={PROGRAM_TONES[row.program]}>{row.program}</Tag>,
  },
  { key: 'end', header: 'Ends', cell: (row) => formatDateLong(row.endDate) },
  { key: 'left', header: 'Days left', cell: (row) => <DaysLeftBadge days={row.daysLeft} /> },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-base font-extrabold text-ink">{title}</h2>
      {children}
    </section>
  );
}

export function StyleguideDemo() {
  const { academy, setAcademy } = useAcademy();
  const [filter, setFilter] = useState('All');
  const [toast, setToast] = useState<string | null>(null);
  const [idConfirmed, setIdConfirmed] = useState(false);

  const suggestedId = nextAcademyId(academy, academy === 'change' ? ['cf599', '10618'] : []);

  function showToast(message: string) {
    setToast(message);
    setTimeout(() => {
      setToast(null);
    }, 2500);
  }

  return (
    <main className="mx-auto w-full max-w-[1200px] space-y-8 px-4 py-6 lg:px-6">
      <header className="space-y-3">
        <h1 className="text-[26px] font-extrabold text-ink">Style guide</h1>
        <p className="text-sm font-medium text-ink-muted">
          Every part of the design system, in the current academy theme. Switch the academy to see
          both looks.
        </p>
        <div className="max-w-xs">
          <AcademySwitch value={academy} onChange={setAcademy} />
        </div>
      </header>

      <Section title="Buttons, chips and tags">
        <div className="flex flex-wrap gap-2">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="whatsapp">WhatsApp</Button>
          <Button variant="danger">Danger</Button>
          <Button disabled>Disabled</Button>
          <Button aria-label="Add">
            <Plus aria-hidden size={18} strokeWidth={2} />
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {['All', 'New', 'Interested', 'Thinking'].map((name, index) => (
            <Chip
              key={name}
              selected={filter === name}
              count={index * 7 + 4}
              onClick={() => {
                setFilter(name);
              }}
            >
              {name}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone="ladies">Ladies</Tag>
          <Tag tone="mixed">Mixed</Tag>
          <Tag tone="juniors">Juniors</Tag>
          <Tag tone="success">Paid</Tag>
          <Tag tone="info">Expected</Tag>
          <Tag tone="warning">Gap</Tag>
          <Tag tone="danger">Overdue</Tag>
          <Tag tone="purple">Recover</Tag>
          <Tag>Meta ad</Tag>
          <IdBadge id="cf512" />
          <IdBadge id="10618" />
          <IdBadge id="x14" />
          <DaysLeftBadge days={2} />
          <DaysLeftBadge days={12} />
          <DaysLeftBadge days={40} />
          <DaysLeftBadge days={-4} />
        </div>
      </Section>

      <Section title="Target and stat tiles">
        <div className="grid gap-3.5 lg:grid-cols-2">
          <TargetCard target={150000} achieved={62000} expected={48000} />
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <StatTile value={12} label="Call today" />
            <StatTile value={5} label="New leads" tone="info" />
            <StatTile value={9} label="Expiring" tone="warning" />
            <StatTile value={4} label="Recover" tone="purple" />
          </div>
        </div>
      </Section>

      <Section title="People">
        <div className="grid gap-3.5 lg:grid-cols-2">
          <Card>
            <PersonRow
              name="Marwa Samir"
              reason="Asked for a trial class on Friday"
              phone="201015336450"
              href="/leads/marwa"
              tags={
                <>
                  <IdBadge id="cf512" />
                  <Tag tone="ladies">Ladies</Tag>
                </>
              }
            />
            <div className="border-t border-divider" />
            <PersonRow name="Omar Hassan" reason="Phone needs checking" phone={null} />
          </Card>
          <Card>
            <Timeline
              items={[
                { title: 'Interested', note: 'Wants evenings only', date: '18 Dec 2026' },
                { title: 'No answer', date: '16 Dec 2026' },
                { title: 'Lead created', note: 'Meta ad', date: '15 Dec 2026' },
              ]}
            />
          </Card>
        </div>
        <DataTable
          caption="Members expiring soon"
          columns={MEMBER_COLUMNS}
          rows={MEMBERS}
          getRowKey={(row) => row.id}
        />
      </Section>

      <Section title="Log a call, suggestion and ID">
        <div className="grid gap-3.5 lg:grid-cols-3">
          <Card>
            <CallLogForm
              onSave={async () => {
                await Promise.resolve();
                showToast('Saved');
              }}
            />
          </Card>
          <SuggestionCard
            packageName="6 months"
            price={12000}
            reason="Most bought in Ladies"
            onAccept={() => {
              showToast('Package accepted');
            }}
            onChange={() => {
              showToast('Pick another package');
            }}
          />
          <IdConfirmCard
            suggestedId={suggestedId}
            inGolds={academy === 'change'}
            disabled={idConfirmed}
            onConfirm={() => {
              setIdConfirmed(true);
              showToast(`${suggestedId} confirmed`);
            }}
          />
        </div>
      </Section>

      <Section title="Loading, empty and error">
        <div className="grid gap-3.5 lg:grid-cols-3">
          <Card>
            <SkeletonList />
          </Card>
          <EmptyState
            title="No follow-ups today"
            hint="Add a lead to start your call list."
            action={<Button>Add a lead</Button>}
          />
          <ErrorState
            message="Could not load the leads. Check your internet and try again."
            onRetry={() => {
              showToast('Trying again…');
            }}
          />
        </div>
      </Section>

      <Section title="Navigation">
        <p className="text-sm font-medium text-ink-muted">
          Phone bottom bar, and the laptop sidebar. On a real screen only one of them shows.
        </p>
        <div className="max-w-sm overflow-hidden rounded-card border border-line">
          <BottomNav activeHref="/" inline />
        </div>
        <Sidebar activeHref="/leads" academy={academy} onAcademyChange={setAcademy} inline />
      </Section>

      <Toast message={toast} />
    </main>
  );
}
