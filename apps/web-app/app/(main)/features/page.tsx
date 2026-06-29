'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Shield, Lock, Brain, FileText } from 'lucide-react';
import Link from 'next/link';
import { AppFooter } from '@/components/AppFooter';

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-background transition-colors">
      <HeroSection />
      <FeatureSections />
      <TechnicalHighlights />
      <BottomCTA />
      <AppFooter />
    </div>
  );
}

function HeroSection() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24 md:py-32">
      <div className="flex flex-col items-center text-center">
        <h1 className="text-5xl md:text-6xl font-bold text-foreground mb-6 text-balance">
          让每一次文档处理，都安全、智能、可控
        </h1>
        <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl text-pretty leading-relaxed">
          我们用技术守护隐私，用AI提升效率。
        </p>
      </div>
    </section>
  );
}

function FeatureSections() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-16">
      <div className="space-y-32">
        {/* Feature 1 - Image Left */}
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div className="bg-muted rounded-lg aspect-video flex items-center justify-center">
            <Shield className="h-24 w-24 text-muted-foreground" />
          </div>
          <div>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">本地优先，隐私安全</h2>
            <p className="text-lg text-muted-foreground leading-relaxed mb-4">所有处理均在本地完成，无需上传。</p>
            <p className="text-lg text-muted-foreground leading-relaxed">提供浏览器沙盒隔离与加密缓存。</p>
          </div>
        </div>

        {/* Feature 2 - Image Right */}
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div className="order-2 md:order-1">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">AI 智能识别</h2>
            <p className="text-lg text-muted-foreground leading-relaxed mb-4">采用NER与OCR结合的混合模型。</p>
            <p className="text-lg text-muted-foreground leading-relaxed">自动标注关键信息并可手动微调。</p>
          </div>
          <div className="bg-muted rounded-lg aspect-video flex items-center justify-center order-1 md:order-2">
            <Brain className="h-24 w-24 text-muted-foreground" />
          </div>
        </div>

        {/* Feature 3 - Image Left */}
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div className="bg-muted rounded-lg aspect-video flex items-center justify-center">
            <Lock className="h-24 w-24 text-muted-foreground" />
          </div>
          <div>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">自定义脱敏规则</h2>
            <p className="text-lg text-muted-foreground leading-relaxed mb-4">支持正则表达式与关键词策略。</p>
            <p className="text-lg text-muted-foreground leading-relaxed">企业可导入脱敏模板与内部规范。</p>
          </div>
        </div>

        {/* Feature 4 - Image Right */}
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div className="order-2 md:order-1">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">专业报告导出</h2>
            <p className="text-lg text-muted-foreground leading-relaxed">一键生成脱敏报告，包含操作日志与识别摘要。</p>
          </div>
          <div className="bg-muted rounded-lg aspect-video flex items-center justify-center order-1 md:order-2">
            <FileText className="h-24 w-24 text-muted-foreground" />
          </div>
        </div>
      </div>
    </section>
  );
}

function TechnicalHighlights() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24 md:py-32 bg-muted/50">
      <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
        <Card className="p-8 border-2 border-border bg-card text-center">
          <h3 className="text-xl font-bold text-foreground mb-2">本地模型推理</h3>
          <p className="text-muted-foreground">无需云端，保护隐私</p>
        </Card>
        <Card className="p-8 border-2 border-border bg-card text-center">
          <h3 className="text-xl font-bold text-foreground mb-2">零云端传输</h3>
          <p className="text-muted-foreground">数据不离开设备</p>
        </Card>
        <Card className="p-8 border-2 border-border bg-card text-center">
          <h3 className="text-xl font-bold text-foreground mb-2">AES加密缓存</h3>
          <p className="text-muted-foreground">安全存储临时数据</p>
        </Card>
      </div>
    </section>
  );
}

function BottomCTA() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24 md:py-32">
      <div className="flex flex-col items-center text-center">
        <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-12 text-balance">立即体验 AI 脱敏的安全力量</h2>
        <Link href="/workspace">
          <Button size="lg" className="bg-foreground text-background hover:bg-foreground/90 text-lg px-12 py-6 h-auto">
            免费开始使用
          </Button>
        </Link>
      </div>
    </section>
  );
}
