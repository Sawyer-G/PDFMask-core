import { LandingPageSearchParams } from '@/app/(main)/page';
import { Banner } from '@/components/banner';
import { CallToAction01 } from '@/components/titanium/mantine/blocks/call-to-action';
import { Faq01 } from '@/components/titanium/mantine/blocks/faq-01';
import { Footer01 } from '@/components/titanium/mantine/blocks/footer-01';
import { Hero01, Hero01Props } from '@/components/titanium/mantine/blocks/hero-01';
import { HowItWorks01 } from '@/components/titanium/mantine/blocks/how-it-works';
import { Pricing02 } from '@/components/titanium/mantine/blocks/pricing';
import { Security } from '@/components/titanium/mantine/blocks/security';
import { UseCases01 } from '@/components/titanium/mantine/blocks/use-cases-01';
import { VideoDemo } from '@/components/titanium/mantine/blocks/video-demo';
import { getPaymentProvider, getCommercialConfig } from '@/lib/commercial/container';
import { isCommercialFeatureEnabled } from '@/lib/commercial/features';
import { supabaseClient } from '@/lib/supabase/client';
import { getRouteUrl } from '@/routing/get-route-url';
import { Container } from '@mantine/core';
import { isNil } from 'lodash';
import { useRouter } from 'next/navigation';

type LandingPageProps = Hero01Props & {
  searchParams: LandingPageSearchParams;
};

export const LandingPage = ({ setFile, onClickSampleImage, searchParams }: LandingPageProps) => {
  const router = useRouter();

  const onClick = async (priceId: string) => {
    const paymentProvider = getPaymentProvider();
    const commercialConfig = getCommercialConfig();

    if (!paymentProvider || !commercialConfig) {
      // 商业功能未启用，跳转到注册页面
      router.push(getRouteUrl({ to: '/sign-up', params: { priceId } }));
      return;
    }

    const supabase = supabaseClient();
    const { data: userData } = await supabase.auth.getUser();
    if (isNil(userData.user)) {
      router.push(getRouteUrl({ to: '/sign-up', params: { priceId } }));
      return;
    }

    try {
      const checkoutSession = await paymentProvider.createCheckoutSession({
        priceId,
        userId: userData.user.id,
      });

      if (checkoutSession.url) {
        window.location.href = checkoutSession.url;
      } else if (checkoutSession.sessionId) {
        // 对于 Stripe，需要客户端重定向
        const stripe = await import('@stripe/stripe-js').then((m) =>
          m.loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '')
        );
        void stripe?.redirectToCheckout({ sessionId: checkoutSession.sessionId });
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error creating checkout session:', error);
      router.push(getRouteUrl({ to: '/sign-up', params: { priceId } }));
    }
  };

  return (
    <Container fluid px={0}>
      <Banner searchParams={searchParams} />
      <Hero01 setFile={setFile} onClickSampleImage={onClickSampleImage} />
      <UseCases01 />
      <HowItWorks01 />
      {isCommercialFeatureEnabled() && getCommercialConfig()?.getProducts()?.length ? (
        <Pricing02
          callToActions={[
            null,
            ...(getCommercialConfig()?.getProducts() || []).map((x) => ({
              key: x.stripePriceId || x.paddlePriceId || x.zpayProductId || x.name,
              label: 'Get started',
              onClick: () =>
                onClick(x.stripePriceId || x.paddlePriceId || x.zpayProductId || ''),
            })),
          ]}
        />
      ) : null}
      <Security />
      {process.env.NEXT_PUBLIC_DEMO_VIDEO_URL ? <VideoDemo /> : null}
      <CallToAction01 />
      <Faq01 />
      <Footer01 />
    </Container>
  );
};
