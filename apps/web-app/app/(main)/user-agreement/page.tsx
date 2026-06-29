'use client';

import Link from 'next/link';
import { CONFIG } from '@/config';

const getSections = (siteName: string) => [
  {
    title: '1. 服务说明',
    content: [
      `${siteName} 提供 PDF/图片脱敏编辑能力。具体功能以你部署的版本和配置为准。`,
      '若你使用的是社区自托管版本，请自行评估是否满足你的合规与安全要求。',
    ],
  },
  {
    title: '2. 使用限制',
    content: [
      '请勿上传违反法律法规的内容，或未经授权的他人隐私、商业秘密。',
      'AI 识别结果仅供参考，请在导出前人工复核脱敏效果。',
    ],
  },
  {
    title: '3. 隐私与数据',
    content: [
      '数据处理行为取决于你的部署方式、存储配置与第三方服务（如 OCR、LLM、对象存储）。',
      '自托管部署时，数据流转由部署者负责配置与告知。',
    ],
  },
  {
    title: '4. 知识产权',
    content: [
      `${siteName} 及相关源代码受开源许可保护。请遵循对应 LICENSE 使用、修改和分发。`,
      '用户保留对自身上传内容的所有权，并应确保拥有合法使用权。',
    ],
  },
  {
    title: '5. 免责声明',
    content: [
      '软件按“现状”提供，不对服务的稳定性、准确性或适用性作任何明示或暗示保证。',
      '因使用本软件造成的直接或间接损失，由使用者自行承担，法律另有规定的除外。',
    ],
  },
];

export default function UserAgreementPage() {
  const sections = getSections(CONFIG.site.name);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-4xl mx-auto px-6 py-12 space-y-10">
        <header className="space-y-4 text-center">
          <div className="flex justify-center">
            <Link href="/" className="text-3xl font-bold">
              {CONFIG.site.name}
            </Link>
          </div>
          <div>
            <h1 className="text-4xl font-bold">用户协议</h1>
            <p className="text-muted-foreground mt-2">最后更新：{new Date().toLocaleDateString('zh-CN')}</p>
          </div>
        </header>

        <section className="space-y-8">
          {sections.map((section) => (
            <article key={section.title} className="space-y-3">
              <h2 className="text-2xl font-semibold">{section.title}</h2>
              {section.content.map((paragraph, index) => (
                <p key={index} className="leading-relaxed text-muted-foreground">
                  {paragraph}
                </p>
              ))}
            </article>
          ))}
        </section>

        <footer className="border-t border-border pt-6 text-sm text-muted-foreground space-y-2">
          <p>
            如对本协议有任何疑问，请发送邮件至{' '}
            <Link href={`mailto:${CONFIG.support.email}`} className="text-primary hover:underline">
              {CONFIG.support.email}
            </Link>
            。
          </p>
        </footer>
      </div>
    </div>
  );
}
