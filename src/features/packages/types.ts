export interface PackageFormValues {
  name: string;
  priceEgp: number;
  duration: string;
  peopleCount: number;
  perPerson: boolean;
}

export interface ManagedPackage extends PackageFormValues {
  id: string;
  sold: boolean;
  /** What the package costs in total (price x people when priced per person). */
  totalEgp: number;
}

export type PackageEditorResult =
  { type: 'cancel' } | { type: 'saved' } | { type: 'deleted' } | { type: 'hidden' };
