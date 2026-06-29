'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Link from 'next/link';
import { AppFooter } from '@/components/AppFooter';

export type LandingPageSearchParams = Record<string, string | string[] | undefined>;

export default function Home() {
  return (
    <div className="min-h-screen bg-background transition-colors">
      <HeroSection />
      <FeaturesSection />
      <FinalCTASection />
      <AppFooter />
    </div>
  );
}

function HeroSection() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24 md:py-32">
      <div className="flex flex-col items-center text-center">
        <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-foreground mb-6 text-balance">
          PDF 文档智能脱敏
        </h1>
        <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-foreground mb-6 text-balance flex items-center justify-center gap-4 md:gap-6 lg:gap-8">
          <span>保护隐私</span>
          <span>安全无忧</span>
        </h1>
        <p className="text-xl md:text-2xl text-muted-foreground mb-12 max-w-3xl text-pretty leading-relaxed">
          依托大语言模型，智能精准隐匿文档中的敏感信息，助您即刻无忧分享。
        </p>
        <Link href="/workspace">
          <Button size="lg" className="bg-foreground text-background hover:bg-foreground/90 text-lg px-8 py-6 h-auto">
            立即编辑您的 PDF 或图片
          </Button>
        </Link>
      </div>
    </section>
  );
}

function FeaturesSection() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24 md:py-32 bg-background transition-colors">
      <div className="text-center mb-16">
        <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-4">核心能力</h2>
        <p className="text-lg text-muted-foreground">从识别到导出，覆盖常见脱敏流程</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
        <FeatureCard
          title="AI 智能识别"
          description="结合 OCR 与大语言模型，识别姓名、地址、证件号等常见敏感字段。"
        />
        <FeatureCard
          title="手动精细调整"
          description="支持框选、规则与预览，人工复核后再导出，降低漏脱风险。"
        />
        <FeatureCard
          title="报告与历史"
          description="可生成脱敏报告并保存处理历史，便于审计与追溯（取决于你的部署配置）。"
        />
        <FeatureCard
          title="可自托管"
          description="核心代码开源，可按需接入自己的 OCR、存储、认证与计费系统。"
        />
      </div>
    </section>
  );
}

type FeatureCardProps = {
  title: string;
  description: string;
};

function FeatureCard({ title, description }: FeatureCardProps) {
  return (
    <Card className="p-8 border-2 border-border hover:border-foreground transition-colors hover:shadow-lg bg-card">
      <div className="flex flex-col gap-4">
        <h3 className="text-2xl font-bold text-foreground">{title}</h3>
        <p className="text-muted-foreground leading-relaxed">{description}</p>
      </div>
    </Card>
  );
}

function FinalCTASection() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24 md:py-32 bg-background transition-colors">
      <div className="flex flex-col items-center text-center">
        <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-6 text-balance">
          立即体验 PDF 脱敏工具
        </h2>
        <p className="text-xl text-muted-foreground mb-12 max-w-2xl text-pretty leading-relaxed">
          上传文档，AI 辅助识别敏感信息，支持手动复核与导出。
        </p>
        <Link href="/workspace">
          <Button
            size="lg"
            className="bg-foreground text-background hover:bg-foreground/90 hover:scale-105 transition-transform text-lg px-12 py-6 h-auto"
          >
            免费开始使用
          </Button>
        </Link>
      </div>
    </section>
  );
}
