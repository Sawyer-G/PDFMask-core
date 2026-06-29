import { getRouteUrl } from '@/routing/get-route-url';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';

/**
 * 订阅计划页面（开源版本占位）
 *
 * 商业版本的订阅计划页面位于 apps/web-app-commercial/app/plans/page.tsx
 */
export default function PlansPage() {
  return (
    <div className="container mx-auto py-12 px-4">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">Plans and features</h1>
        <p className="text-xl text-muted-foreground">Used by the world's most innovative teams</p>
      </div>

      <Card className="max-w-2xl mx-auto">
            <CardHeader>
          <CardTitle>Subscription Plans</CardTitle>
              <CardDescription>
            Commercial subscription features are available in the commercial version of this
            application.
              </CardDescription>
            </CardHeader>
        <CardContent>
          <p className="text-muted-foreground mb-4">
            To access subscription plans and features, please contact us or upgrade to the commercial version.
          </p>
            </CardContent>
            <CardFooter>
          <Button asChild>
            <Link href={getRouteUrl({ to: '/' })}>Back to Home</Link>
              </Button>
            </CardFooter>
          </Card>
    </div>
  );
}
