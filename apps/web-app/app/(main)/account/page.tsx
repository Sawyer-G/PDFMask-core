import { getBillingService, getSubscriptionService } from '@/lib/commercial/container';
import { supabaseServiceRoleClient } from '@/lib/supabase/service-role';
import { getRouteUrl } from '@/routing/get-route-url';
import { SUBSCRIPTION_STATUS_DISPLAY } from '@pdfredact/shared-types/subscription-status';
import { format } from 'date-fns';
import { isNil } from 'lodash';
import { redirect } from 'next/navigation';
import { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';

const LabelValueCell = ({
  label,
  value,
}: {
  label: string;
  value: string | ReactNode | undefined;
}) => {
  if (!value) {
    return null;
  }

  return (
    <div className="mb-4">
      <div className="flex justify-between items-center my-2">
        <span className="font-bold text-foreground">{label}</span>
        {typeof value === 'string' ? (
          <span className="text-foreground">{value}</span>
        ) : (
          value
        )}
      </div>
      <div className="border-t border-border my-2" />
    </div>
  );
};

const AccountPage = async () => {
  const supabase = await supabaseServiceRoleClient();
  const { data: profile } = await supabase.from('profiles').select('*').maybeSingle();
  if (!profile) {
    redirect(getRouteUrl({ to: '/sign-up' }));
  }

  // 尝试使用商业功能获取订阅信息
  const subscriptionService = getSubscriptionService();
  const billingService = getBillingService();

  let subscription = null;
  let subscribedProduct = null;
  let pagesAlreadyRedacted: number | undefined;
  let limit: number | undefined;
  let portalUrl: string | null = null;

  if (subscriptionService && billingService) {
    try {
      const { subscription: sub, subscriptionError } =
        await subscriptionService.getSubscription(profile.id, supabase);
      if (!subscriptionError && sub) {
        subscription = sub;
        subscribedProduct = subscriptionService.getSubscribedProduct(sub);

        const billingResult = await billingService.getPagesAlreadyRedactedForBillingPeriod(
          profile.id,
          sub,
          supabase
        );
        if (!billingResult.error) {
          pagesAlreadyRedacted = billingResult.pagesAlreadyRedacted;
          limit = billingResult.limit;
        }

        // 获取客户门户URL
        const portalResult = await subscriptionService.createStripePortalUrl(profile.id);
        portalUrl = portalResult.url;
      }
    } catch (error) {
      // 商业功能出错，继续显示基础账户信息
      // eslint-disable-next-line no-console
      console.error('Error fetching subscription info:', error);
    }
  }

  return (
    <div className="container max-w-2xl mx-auto py-8 px-4">
      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
      <LabelValueCell label="Name" value={profile.name} />
      <LabelValueCell label="Email" value={profile.email} />

          <div className="mt-8">
            <h2 className="text-2xl font-bold mb-4">Subscription</h2>
      {!isNil(subscription) && (
              <div key={subscription.id} className="space-y-4">
          <LabelValueCell
            label="Status"
            value={
                    subscription.status
                      ? SUBSCRIPTION_STATUS_DISPLAY[
                          subscription.status as keyof typeof SUBSCRIPTION_STATUS_DISPLAY
                        ]
                      : undefined
            }
          />
          {!isNil(subscription.current_period_end) && (
            <LabelValueCell
              label="Next billing date"
              value={format(new Date(subscription.current_period_end), 'MM/dd/yyyy')}
            />
          )}
          {!isNil(subscribedProduct) && (
            <LabelValueCell label="Plan" value={subscribedProduct.name} />
          )}
          {!isNil(pagesAlreadyRedacted) && !isNil(limit) && (
                  <LabelValueCell
                    label="Pages redacted"
                    value={`${pagesAlreadyRedacted.toString()} / ${limit.toString()}`}
                  />
          )}
          {!isNil(portalUrl) && (
                  <div className="flex justify-end py-4">
                    <Button asChild size="sm">
                      <a href={portalUrl} target="_blank" rel="noopener noreferrer">
                Manage subscription
                      </a>
                    </Button>
                  </div>
          )}
              </div>
      )}
      {isNil(subscription) && (
              <Button asChild size="sm">
                <Link href={getRouteUrl({ to: '/plans' })}>View plans</Link>
              </Button>
      )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AccountPage;
