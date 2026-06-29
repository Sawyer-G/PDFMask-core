import { LandingPageSearchParams } from '@/app/(main)/page';

/**
 * 营销 Banner（已禁用）。
 * 历史上用于 ProductHunt 等发布活动，开源版本默认不展示。
 */
export const Banner = ({
  searchParams: _searchParams,
}: {
  today?: Date;
  searchParams: LandingPageSearchParams;
}) => null;
