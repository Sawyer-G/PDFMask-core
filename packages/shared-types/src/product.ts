export type CheckoutMode = 'payment' | 'subscription' | 'setup';

export type Product = {
  stripePriceId: string;
  name: string;
  price: number;
  description: string;
  mode: CheckoutMode;
  trialPeriodDays?: number;
  billingCycleDocumentPageLimit: number;
};
