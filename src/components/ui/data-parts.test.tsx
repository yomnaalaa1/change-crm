import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { PersonRow } from '@/components/ui/person-row';
import { TargetCard } from '@/components/ui/target-card';
import { Timeline } from '@/components/ui/timeline';

describe('TargetCard', () => {
  it('shows achieved, expected and the gap', () => {
    render(<TargetCard target={150000} achieved={62000} expected={48000} />);
    expect(screen.getByText('Gap')).toBeInTheDocument();
    expect(screen.getByText('40,000')).toBeInTheDocument();
    expect(screen.getByText('48,000')).toBeInTheDocument();
    expect(screen.getByText('41%')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Achieved 41%, expected 32%' })).toBeInTheDocument();
  });

  it('says "Ahead by" when the gap is negative', () => {
    render(<TargetCard target={100000} achieved={80000} expected={30000} />);
    expect(screen.getByText('Ahead by')).toBeInTheDocument();
    expect(screen.getByText('10,000')).toBeInTheDocument();
    expect(screen.queryByText('Gap')).not.toBeInTheDocument();
  });
});

describe('PersonRow', () => {
  it('has WhatsApp and Call links with names and the right addresses', () => {
    render(<PersonRow name="Marwa Samir" reason="Asked for a trial" phone="201015336450" />);
    expect(screen.getByRole('link', { name: 'WhatsApp Marwa Samir' })).toHaveAttribute(
      'href',
      'https://wa.me/201015336450',
    );
    expect(screen.getByRole('link', { name: 'Call Marwa Samir' })).toHaveAttribute(
      'href',
      'tel:+201015336450',
    );
    expect(screen.getByText('Asked for a trial')).toBeInTheDocument();
  });

  it('shows the first letter in the avatar and links the name when there is a page', () => {
    render(<PersonRow name="marwa samir" reason="x" phone="201015336450" href="/leads/marwa" />);
    expect(screen.getByText('M')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'marwa samir' })).toHaveAttribute(
      'href',
      '/leads/marwa',
    );
  });

  it('shows "Check phone" and no buttons when the phone is not valid', () => {
    render(<PersonRow name="Omar" reason="Needs checking" phone={null} />);
    expect(screen.getByText('Check phone')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /WhatsApp/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Call/ })).not.toBeInTheDocument();
  });
});

describe('Timeline', () => {
  it('lists the events in order', () => {
    render(
      <Timeline
        items={[
          { title: 'Interested', note: 'Evenings only', date: '18 Dec 2026' },
          { title: 'Lead created', date: '15 Dec 2026' },
        ]}
      />,
    );
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(within(items[0] as HTMLElement).getByText('Evenings only')).toBeInTheDocument();
    expect(within(items[1] as HTMLElement).getByText('15 Dec 2026')).toBeInTheDocument();
  });
});

describe('DataTable', () => {
  interface Row {
    id: string;
    name: string;
    amount: number;
  }
  const columns: readonly DataTableColumn<Row>[] = [
    { key: 'name', header: 'Name', cell: (row) => row.name },
    { key: 'amount', header: 'Amount', cell: (row) => String(row.amount), align: 'right' },
  ];
  const rows: readonly Row[] = [
    { id: 'a', name: 'Marwa', amount: 4000 },
    { id: 'b', name: 'Omar', amount: 7000 },
  ];

  it('is a real table with a caption, headers and rows', () => {
    render(<DataTable caption="Payments" columns={columns} rows={rows} getRowKey={(r) => r.id} />);
    expect(screen.getByRole('table', { name: 'Payments' })).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Name',
      'Amount',
    ]);
    expect(screen.getAllByRole('row')).toHaveLength(3);
    expect(screen.getByRole('cell', { name: 'Omar' })).toBeInTheDocument();
  });
});
