import type { Metadata } from 'next';

import { StyleguideDemo } from './styleguide-demo';

export const metadata: Metadata = {
  title: 'Style guide — Change & X Fit CRM',
  robots: { index: false },
};

export default function StyleguidePage() {
  return <StyleguideDemo />;
}
