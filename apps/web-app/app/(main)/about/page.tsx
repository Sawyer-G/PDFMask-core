'use client';

import Link from 'next/link';
import { CONFIG } from '@/config';
import { AppFooter } from '@/components/AppFooter';

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background transition-colors">
      <section className="mx-auto max-w-7xl px-6 py-24 md:py-32">
        <div className="flex flex-col items-center text-center max-w-3xl mx-auto">
          <h1 className="text-5xl md:text-6xl font-bold text-foreground mb-6 text-balance">
            关于 {CONFIG.site.name}
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground text-pretty leading-relaxed">
            {CONFIG.site.name} 是一个开源的 PDF/图片智能脱敏工具，帮助用户在分享文档前识别并遮盖敏感信息。
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-16 space-y-12">
        <article className="space-y-4 border-t-4 border-foreground pt-8">
          <h2 className="text-3xl font-bold text-foreground">项目定位</h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            本项目面向需要处理合同、简历、报表等文档的个人与团队，提供 OCR + AI 识别、手动框选、规则脱敏与导出能力。
            你可以自托管部署，也可以在此基础上扩展企业级订阅与计费功能。
          </p>
        </article>

        <article className="space-y-4 border-t-4 border-foreground pt-8">
          <h2 className="text-3xl font-bold text-foreground">开源与许可</h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            核心 Web 应用采用 AGPL-3.0 许可。欢迎提交 Issue、Pull Request，或 fork 后自行部署。
            {CONFIG.github.repoUrl ? (
              <>
                {' '}
                源码仓库：
                <Link href={CONFIG.github.repoUrl} className="text-primary hover:underline ml-1" target="_blank">
                  GitHub
                </Link>
              </>
            ) : null}
          </p>
        </article>

        <article className="space-y-4 border-t-4 border-foreground pt-8">
          <h2 className="text-3xl font-bold text-foreground">联系我们</h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            如有问题、合作或安全披露，请发送邮件至{' '}
            <Link href={`mailto:${CONFIG.support.email}`} className="text-primary hover:underline">
              {CONFIG.support.email}
            </Link>
          </p>
        </article>
      </section>

      <AppFooter />
    </div>
  );
}
