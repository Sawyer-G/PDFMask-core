'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Check } from 'lucide-react';
import { AppFooter } from '@/components/AppFooter';
import { isCommercialFeatureEnabled } from '@/lib/commercial/features';

export default function PricingPage() {
  if (!isCommercialFeatureEnabled()) {
    return (
      <div className="min-h-screen bg-background transition-colors">
        <section className="mx-auto max-w-3xl px-6 py-24 text-center">
          <h1 className="text-4xl font-bold mb-4">定价</h1>
          <p className="text-muted-foreground mb-8">
            当前部署未启用商业模块。开源版本可免费使用核心脱敏功能；订阅与计费需配置 web-app-commercial。
          </p>
          <Button asChild>
            <Link href="/workspace">前往工作区</Link>
          </Button>
        </section>
        <AppFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background transition-colors">
      <HeroSection />
      <PricingPlans />
      <FAQSection />
      <BottomCTA />
      <AppFooter />
    </div>
  );
}

function HeroSection() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24 md:py-32">
      <div className="flex flex-col items-center text-center">
        <h1 className="text-5xl md:text-6xl font-bold text-foreground mb-6 text-balance">灵活定价 适合每一个你</h1>
        <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl text-pretty leading-relaxed">
          个人、团队与企业，都能找到合适方案。
        </p>
      </div>
    </section>
  );
}

function PricingPlans() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-16">
      <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
        {/* Free Plan */}
        <Card className="p-8 border-2 border-border hover:border-foreground transition-colors">
          <h3 className="text-2xl font-bold text-foreground mb-2">个人版</h3>
          <p className="text-muted-foreground mb-6">免费</p>
          <div className="space-y-4 mb-8">
            <div className="flex items-start gap-2">
              <Check className="h-5 w-5 text-foreground mt-0.5 flex-shrink-0" />
              <span className="text-foreground">本地文件处理</span>
            </div>
            <div className="flex items-start gap-2">
              <Check className="h-5 w-5 text-foreground mt-0.5 flex-shrink-0" />
              <span className="text-foreground">正则脱敏</span>
            </div>
            <div className="flex items-start gap-2">
              <Check className="h-5 w-5 text-foreground mt-0.5 flex-shrink-0" />
              <span className="text-foreground">每日 3 个文件</span>
            </div>
          </div>
          <Button
            className="w-full bg-background text-foreground border-2 border-foreground opacity-60 cursor-not-allowed"
            disabled
            aria-disabled="true"
          >
            功能开发中
          </Button>
        </Card>

        {/* Professional Plan - Highlighted */}
        <Card className="p-8 border-4 border-foreground relative hover:shadow-xl transition-shadow">
          <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-foreground text-background px-4 py-1 rounded-full text-sm font-semibold">
            推荐
          </div>
          <h3 className="text-2xl font-bold text-foreground mb-2">专业版</h3>
          <div className="mb-6">
            <span className="text-muted-foreground mb-6">开发中</span>
          </div>
          <div className="space-y-4 mb-8">
            <div className="flex items-start gap-2">
              <Check className="h-5 w-5 text-foreground mt-0.5 flex-shrink-0" />
              <span className="text-foreground">无限文件</span>
            </div>
            <div className="flex items-start gap-2">
              <Check className="h-5 w-5 text-foreground mt-0.5 flex-shrink-0" />
              <span className="text-foreground">AI智能识别</span>
            </div>
            <div className="flex items-start gap-2">
              <Check className="h-5 w-5 text-foreground mt-0.5 flex-shrink-0" />
              <span className="text-foreground">自动报告导出</span>
            </div>
            <div className="flex items-start gap-2">
              <Check className="h-5 w-5 text-foreground mt-0.5 flex-shrink-0" />
              <span className="text-foreground">自定义规则</span>
            </div>
          </div>
          <Button
            className="w-full bg-foreground text-background opacity-60 cursor-not-allowed"
            disabled
            aria-disabled="true"
          >
            功能开发中
          </Button>
        </Card>

        {/* Enterprise Plan */}
        <Card className="p-8 border-2 border-border hover:border-foreground transition-colors">
          <h3 className="text-2xl font-bold text-foreground mb-2">企业版</h3>
          <p className="text-muted-foreground mb-6">联系我们</p>
          <div className="space-y-4 mb-8">
            <div className="flex items-start gap-2">
              <Check className="h-5 w-5 text-foreground mt-0.5 flex-shrink-0" />
              <span className="text-foreground">私有部署</span>
            </div>
            <div className="flex items-start gap-2">
              <Check className="h-5 w-5 text-foreground mt-0.5 flex-shrink-0" />
              <span className="text-foreground">定制模型与API</span>
            </div>
            <div className="flex items-start gap-2">
              <Check className="h-5 w-5 text-foreground mt-0.5 flex-shrink-0" />
              <span className="text-foreground">专属支持服务</span>
            </div>
          </div>
          <Button
            className="w-full bg-background text-foreground border-2 border-foreground opacity-60 cursor-not-allowed"
            disabled
            aria-disabled="true"
          >
            功能开发中
          </Button>
        </Card>
      </div>
    </section>
  );
}

function FAQSection() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24 md:py-32 bg-muted/50">
      <h2 className="text-4xl md:text-5xl font-bold text-foreground text-center mb-16">常见问题</h2>
      <div className="max-w-3xl mx-auto space-y-8">
        <Card className="p-8 border-2 border-border bg-card">
          <h3 className="text-xl font-bold text-foreground mb-3">我的数据会上传吗？</h3>
          <p className="text-muted-foreground leading-relaxed">不会，所有处理均在本地完成。您的文件永远不会离开您的设备。</p>
        </Card>
        <Card className="p-8 border-2 border-border bg-card">
          <h3 className="text-xl font-bold text-foreground mb-3">支持哪些文件格式？</h3>
          <p className="text-muted-foreground leading-relaxed">目前支持 PDF 和常见图片格式（JPG、PNG）。更多格式正在开发中。</p>
        </Card>
        <Card className="p-8 border-2 border-border bg-card">
          <h3 className="text-xl font-bold text-foreground mb-3">可以取消订阅吗？</h3>
          <p className="text-muted-foreground leading-relaxed">可以，您可以随时取消订阅，不会产生额外费用。</p>
        </Card>
        <Card className="p-8 border-2 border-border bg-card">
          <h3 className="text-xl font-bold text-foreground mb-3">企业版有什么优势？</h3>
          <p className="text-muted-foreground leading-relaxed">
            企业版提供私有部署、定制化模型训练、API接口以及专属技术支持，适合有特殊需求的大型组织。
          </p>
        </Card>
      </div>
    </section>
  );
}

function BottomCTA() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24 md:py-32">
      <div className="flex flex-col items-center text-center">
        <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-12 text-balance">准备好提升安全与效率了吗？</h2>
        <Link href="/workspace">
          <Button size="lg" className="bg-foreground text-background hover:bg-foreground/90 text-lg px-12 py-6 h-auto">
            免费开始使用
          </Button>
        </Link>
      </div>
    </section>
  );
}
