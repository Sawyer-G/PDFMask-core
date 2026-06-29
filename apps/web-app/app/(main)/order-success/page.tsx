import { supabaseServerClient } from '@/lib/supabase/server';
import { getRouteUrl } from '@/routing/get-route-url';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { redirect } from 'next/navigation';

const OrderSuccessPage = async () => {
  const supabase = await supabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();

  const userId = userData.user?.id;
  if (!userId) {
    redirect(getRouteUrl({ to: '/sign-up' }));
  }

  return (
    <div className="container max-w-md mx-auto px-4">
      <div className="flex justify-center items-center min-h-[70vh]">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle className="text-center mt-4">Purchase successful.</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-center text-muted-foreground mb-6">
          Your subscription has been successfully created.
            </p>

            <Button asChild className="w-full">
              <Link href={getRouteUrl({ to: '/' })}>Let's get started</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default OrderSuccessPage;
