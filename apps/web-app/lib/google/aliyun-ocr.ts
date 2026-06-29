/* eslint-disable no-continue */
import { Rectangle } from '@pdfredact/shared-types/rectangle';
import { logError, LogDomain } from '@/utils/logger';
import crypto from 'crypto';

const DOMAIN: LogDomain = 'api-analyze-image';

// 阿里云OCR API响应类型定义
interface AliyunOCRResponse {
  Data: {
    Content: string;
    PrismWordsInfo: Array<{
      Word: string;
      Pos: Array<{
        X: number;
        Y: number;
      }>;
    }>;
    PrismWdsInfo: Array<{
      Word: string;
      Prob: number;
      Pos: Array<{
        X: number;
        Y: number;
      }>;
    }>;
  };
  Code: number;
  Message: string;
}

interface AliyunOCRRequest {
  Type: string; // 'Advanced' | 'General'
  Body?: Buffer;
  Url?: string;
  // Advanced类型支持的参数
  OutputOricoord?: boolean;
  OutputCoordinate?: string | boolean;
  AdvancedConfig?: {
    OutputCharInfo?: boolean;
    OutputWordInfo?: boolean;
    OutputLineInfo?: boolean;
  };
  // General类型支持的参数
  OutputStamp?: boolean;
}

type AliyunOCRResult =
  | {
      data: Rectangle[][];
      originalResponse: AliyunOCRResponse;
      error: null;
    }
  | {
      data: null;
      originalResponse: AliyunOCRResponse | null;
      error: Error;
    };

/**
 * 阿里云OCR服务实现
 * 基于阿里云OCR统一识别API
 */
export class AliyunOCRService {
  private accessKeyId: string;
  private accessKeySecret: string;
  private endpoint: string;
  private region: string;
  private debug: boolean;
  private verbose: boolean;

  constructor() {
    this.accessKeyId = process.env.ALIYUN_OCR_ACCESS_KEY_ID || '';
    this.accessKeySecret = process.env.ALIYUN_OCR_ACCESS_KEY_SECRET || '';
    this.endpoint = process.env.ALIYUN_OCR_ENDPOINT || 'ocr-api.cn-hangzhou.aliyuncs.com';
    this.region = process.env.ALIYUN_OCR_REGION || 'cn-hangzhou';
    this.debug = process.env.DEBUG_ALIYUN_OCR === '1';
    this.verbose = process.env.DEBUG_VERBOSE === '1';

    if (!this.accessKeyId || !this.accessKeySecret) {
      logError({
        domain: DOMAIN,
        message: '阿里云OCR配置缺失: ALIYUN_OCR_ACCESS_KEY_ID 和 ALIYUN_OCR_ACCESS_KEY_SECRET 必须配置',
      });
      throw new Error('阿里云OCR配置缺失: ALIYUN_OCR_ACCESS_KEY_ID 和 ALIYUN_OCR_ACCESS_KEY_SECRET 必须配置');
    }
  }

  /**
   * 调用阿里云OCR API
   */
  private async callAliyunOCR(request: AliyunOCRRequest): Promise<AliyunOCRResponse> {
    if (this.debug && this.verbose) {
      console.log('ALIYUN_OCR_DEBUG_CONFIG', {
        accessKeyId: this.accessKeyId ? '***' : null,
        accessKeySecret: this.accessKeySecret ? '***' : null,
        endpoint: this.endpoint,
        region: this.region,
      });
    }

    if (!request.Url) throw new Error('Aliyun OCR: Url or Body is required');

    // 构建 RPC 请求参数
    const endpoint = `https://${this.endpoint}`;
    const publicParams: Record<string, any> = {
      Action: 'RecognizeAllText',
      Version: '2021-07-07',
      Format: 'JSON',
      RegionId: this.region,
      SignatureMethod: 'HMAC-SHA1',
      SignatureVersion: '1.0',
      SignatureNonce: crypto.randomUUID(),
      Timestamp: new Date().toISOString(),
      AccessKeyId: this.accessKeyId,
    };

    const bizParams: Record<string, any> = {
      Type: request.Type,
      Url: request.Url,
    };
    if (request.Type === 'Advanced') {
      bizParams.OutputOricoord = request.OutputOricoord ?? true;
      bizParams.OutputCoordinate = (request.OutputCoordinate as any) ?? 'points';
      if (request.AdvancedConfig) bizParams.AdvancedConfig = JSON.stringify(request.AdvancedConfig);
    } else if (request.Type === 'General') {
      if (request.OutputStamp != null) bizParams.OutputStamp = request.OutputStamp;
    }

    const allParams: Record<string, any> = { ...publicParams, ...bizParams };

    const specialEncode = (str: string) =>
      encodeURIComponent(str)
        .replace(/\+/g, '%20')
        .replace(/\*/g, '%2A')
        .replace(/%7E/g, '~');

    const canonicalizedQuery = Object.keys(allParams)
      .sort()
      .map((key) => `${specialEncode(key)}=${specialEncode(String(allParams[key]))}`)
      .join('&');

    const stringToSign = `GET&${specialEncode('/')}&&${specialEncode(canonicalizedQuery)}`.replace('&&', '&');
    const key = `${this.accessKeySecret}&`;
    const signature = crypto
      .createHmac('sha1', key)
      .update(stringToSign)
      .digest('base64');

    const signedQuery = `${canonicalizedQuery}&Signature=${specialEncode(signature)}`;
    const url = `${endpoint}/?${signedQuery}`;

    if (this.debug && this.verbose) {
      const dbg = {
        type: request.Type,
        url: `${request.Url.substring(0, 100)}...`,
        outputOricoord: request.OutputOricoord ?? (request.Type === 'Advanced' ? true : undefined),
        outputCoordinate: request.OutputCoordinate,
        ...(request.AdvancedConfig ? { advancedConfig: request.AdvancedConfig } : {}),
      };
      console.log('ALIYUN_OCR_DEBUG_REQUEST_URL', dbg);
    }

    const resp = await fetch(url, { method: 'GET' });
    const body = (await resp.json()) as any;
    if (this.debug && this.verbose) {
      console.log('ALIYUN_OCR_DEBUG_BODY_URL', JSON.stringify(body));
    }
    if (!body?.Data) {
      console.log('ALIYUN_OCR_RAW_URL', JSON.stringify(body));
      throw new Error(`阿里云OCR识别失败: ${body?.Message ?? 'No Data'}`);
    }
    return body as AliyunOCRResponse;
  }

  /**
   * 检测PDF文档中的文字（支持多页）
   */
  async detectTextFromPDF({
    gsImageUrl,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    fileUuid: _fileUuid,
    imageDimensions,
  }: {
    gsImageUrl: string;
    fileUuid: string;
    imageDimensions?: { width: number; height: number };
  }): Promise<AliyunOCRResult> {
    try {
      // 对于PDF，我们需要将每一页转换为图片然后分别调用OCR
      // 这里先实现单页处理，后续可以扩展为多页
      const response = await this.callAliyunOCR({
        Type: 'Advanced',
        Url: gsImageUrl,
        OutputOricoord: true,
        OutputCoordinate: 'points',
        AdvancedConfig: {
          // 返回词级/行级信息，便于前端生成矩形框
          OutputWordInfo: true,
          OutputLineInfo: true,
          // 如需更细粒度可以开启字符级
          OutputCharInfo: true,
        },
      });
      if (this.debug && this.verbose) {
        console.log('ALIYUN_OCR_DEBUG_PDF_DATA', JSON.stringify(response.Data));
      }
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if (!response.Data) {
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
        throw new Error(`阿里云OCR识别失败: ${response.Message ?? 'No Data'}`);
      }

      const rectangles = this.transformAliyunResponse(response, imageDimensions);

      return {
        data: rectangles,
        originalResponse: response,
        error: null,
      };
    } catch (error) {
      logError({
        domain: DOMAIN,
        message: '阿里云OCR识别失败',
        error: error instanceof Error ? error : new Error('Unknown error'),
      });

      return {
        data: null,
        originalResponse: null,
        error: error instanceof Error ? error : new Error('Unknown error'),
      };
    }
  }

  /**
   * 检测图像中的文字
   */
  async detectTextFromImage({
    imageUrl,
    imageDimensions,
  }: {
    imageUrl: string;
    imageDimensions?: { width: number; height: number };
  }): Promise<AliyunOCRResult> {
    try {
      const response = await this.callAliyunOCR({
        Type: 'Advanced',
        Url: imageUrl,
        OutputOricoord: true,
        OutputCoordinate: 'points',
        AdvancedConfig: {
          OutputWordInfo: true,
          OutputLineInfo: true,
          OutputCharInfo: true,
        },
      });
      if (this.debug && this.verbose) {
        console.log('ALIYUN_OCR_DEBUG_IMAGE_DATA', JSON.stringify(response.Data));
      }
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if (!response.Data) {
        console.log('ALIYUN_OCR_RAW_IMAGE', JSON.stringify(response));
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
        throw new Error(`阿里云OCR识别失败: ${response.Message ?? 'No Data'}`);
      }

      const rectangles = this.transformAliyunResponse(response, imageDimensions);

      return {
        data: rectangles,
        originalResponse: response,
        error: null,
      };
    } catch (error) {
      logError({
        domain: DOMAIN,
        message: '阿里云OCR识别失败',
        error: error instanceof Error ? error : new Error('Unknown error'),
      });

      return {
        data: null,
        originalResponse: null,
        error: error instanceof Error ? error : new Error('Unknown error'),
      };
    }
  }

  /**
   * 通过 base64 数据检测图像（data URL 或纯 base64）
   */
  async detectTextFromBase64({
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    base64: _base64,
  }: {
    base64: string;
  }): Promise<AliyunOCRResult> {
    try {
      // 当前 SDK 不支持直接传 Body，需要先上传至可访问的 URL（例如 OSS），然后传 Url 调用。
      throw new Error('Aliyun OCR SDK requires Url. Upload image to OSS and pass Url.');
    } catch (error) {
      logError({
        domain: DOMAIN,
        message: '阿里云OCR识别失败(base64)',
        error: error instanceof Error ? error : new Error('Unknown error'),
      });

      return {
        data: null,
        originalResponse: null,
        error: error instanceof Error ? error : new Error('Aliyun OCR requires Url'),
      };
    }
  }

  /**
   * 转换阿里云OCR响应为标准格式
   * @param response - 阿里云OCR API响应
   * @param imageDimensions - 图片/PDF的真实尺寸，用于精确的坐标归一化
   */
  private transformAliyunResponse(
    response: AliyunOCRResponse,
    imageDimensions?: { width: number; height: number }
  ): Rectangle[][] {
    const data: any = response.Data;
    if (this.debug && this.verbose) {
      console.log('ALIYUN_OCR_TRANSFORM_INPUT', JSON.stringify(data));
    }

    const { PrismWordsInfo, PrismWdsInfo, SubImages, Regions, WordInfo, LineInfo } = data ?? {};

    // 1) 优先解析 PrismWordsInfo (Advanced模式返回的坐标格式)
    if (Array.isArray(PrismWordsInfo) && PrismWordsInfo.length > 0) {
      const rects: Rectangle[] = [];
      for (const word of PrismWordsInfo as any[]) {
        const text = (word as any).Word ?? (word as any).Content ?? '';
        const pos = (word as any).Pos ?? (word as any).Position ?? (word as any).Positions;
        if (!Array.isArray(pos) || pos.length < 2) continue;
        const xs = pos.map((p: any) => p.X ?? p.x).filter((n: any) => typeof n === 'number');
        const ys = pos.map((p: any) => p.Y ?? p.y).filter((n: any) => typeof n === 'number');
        if (!xs.length || !ys.length) continue;
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);
        rects.push({
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
          text,
          sensitive: false,
        });
      }
      if (rects.length > 0) {
        if (this.debug) console.log('ALIYUN_OCR_TRANSFORM_OUTPUT', [rects]);
        return [rects];
      }
    }

    // 1.5) 解析 PrismWdsInfo (另一种可能格式)
    if (Array.isArray(PrismWdsInfo) && PrismWdsInfo.length > 0) {
      const rects: Rectangle[] = [];
      for (const word of PrismWdsInfo as any[]) {
        const text = (word as any).Word ?? (word as any).Content ?? '';
        const pos = (word as any).Pos ?? (word as any).Position ?? (word as any).Positions;
        if (!Array.isArray(pos) || pos.length < 2) continue;
        const xs = pos.map((p: any) => p.X ?? p.x).filter((n: any) => typeof n === 'number');
        const ys = pos.map((p: any) => p.Y ?? p.y).filter((n: any) => typeof n === 'number');
        if (!xs.length || !ys.length) continue;
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);
        rects.push({
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
          text,
          sensitive: false,
        });
      }
      if (rects.length > 0) {
        if (this.debug) console.log('ALIYUN_OCR_TRANSFORM_OUTPUT', [rects]);
        return [rects];
      }
    }

    // 1.7) 解析 WordInfo (单词级别信息)
    if (Array.isArray(WordInfo) && WordInfo.length > 0) {
      const rects: Rectangle[] = [];
      for (const word of WordInfo as any[]) {
        const text = (word as any).Word ?? (word as any).Content ?? '';
        const bbox = (word as any).BoundingBox ?? (word as any).Box;
        if (bbox && typeof bbox.Left === 'number' && typeof bbox.Top === 'number' &&
            typeof bbox.Width === 'number' && typeof bbox.Height === 'number') {
          rects.push({
            x: bbox.Left,
            y: bbox.Top,
            width: bbox.Width,
            height: bbox.Height,
            text,
            sensitive: false,
          });
        } else {
          const pos = (word as any).Pos ?? (word as any).Position ?? (word as any).Positions;
          if (!Array.isArray(pos) || pos.length < 2) continue;
          const xs = pos.map((p: any) => p.X ?? p.x).filter((n: any) => typeof n === 'number');
          const ys = pos.map((p: any) => p.Y ?? p.y).filter((n: any) => typeof n === 'number');
          if (!xs.length || !ys.length) continue;
          const minX = Math.min(...xs);
          const maxX = Math.max(...xs);
          const minY = Math.min(...ys);
          const maxY = Math.max(...ys);
          rects.push({
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
          text,
          sensitive: false,
        });
        }
      }
      if (rects.length > 0) {
        if (this.debug) console.log('ALIYUN_OCR_TRANSFORM_OUTPUT', [rects]);
        return [rects];
      }
    }

    // 1.8) 解析 LineInfo (行级别信息)
    if (Array.isArray(LineInfo) && LineInfo.length > 0) {
      const rects: Rectangle[] = [];
      for (const line of LineInfo as any[]) {
        const text = (line as any).Text ?? (line as any).Content ?? '';
        const bbox = (line as any).BoundingBox ?? (line as any).Box;
        if (bbox && typeof bbox.Left === 'number' && typeof bbox.Top === 'number' &&
            typeof bbox.Width === 'number' && typeof bbox.Height === 'number') {
          rects.push({
            x: bbox.Left,
            y: bbox.Top,
            width: bbox.Width,
            height: bbox.Height,
            text,
            sensitive: false,
          });
        } else {
          const pos = (line as any).Pos ?? (line as any).Position ?? (line as any).Positions;
          if (!Array.isArray(pos) || pos.length < 2) continue;
          const xs = pos.map((p: any) => p.X ?? p.x).filter((n: any) => typeof n === 'number');
          const ys = pos.map((p: any) => p.Y ?? p.y).filter((n: any) => typeof n === 'number');
          if (!xs.length || !ys.length) continue;
          const minX = Math.min(...xs);
          const maxX = Math.max(...xs);
          const minY = Math.min(...ys);
          const maxY = Math.max(...ys);
          rects.push({
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
          text,
          sensitive: false,
        });
        }
      }
      if (rects.length > 0) {
        if (this.debug) console.log('ALIYUN_OCR_TRANSFORM_OUTPUT', [rects]);
        return [rects];
      }
    }

    const extractBBoxFromAnyPoints = (
      obj: any
    ): { x: number; y: number; width: number; height: number } | null => {
      if (!obj || typeof obj !== 'object') return null;
      const candidates: any[] = [];
      // Common containers possibly holding points
      const keys = [
        'Points',
        'points',
        'Vertices',
        'vertices',
        'Positions',
        'positions',
        'Polygon',
        'polygon',
        'BlockPolygon',
        'BlockBox',
        'BlockFrame',
        'Frame',
        'Box',
        'BoundingBox',
      ];
      for (const k of keys) {
        const v = obj[k];
        if (Array.isArray(v)) candidates.push(v);
        if (v && Array.isArray(v.Points)) candidates.push(v.Points);
      }
      for (const arr of candidates) {
        if (!Array.isArray(arr) || arr.length < 2) continue;
        const xs = arr.map((p: any) => p.X ?? p.x).filter((n: any) => typeof n === 'number');
        const ys = arr.map((p: any) => p.Y ?? p.y).filter((n: any) => typeof n === 'number');
        if (!xs.length || !ys.length) continue;
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);
        return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
      }
      return null;
    };

    const extractBBoxFromAnyCenterRect = (
      obj: any
    ): {
      x: number;
      y: number;
      width: number;
      height: number;
    } | null => {
      if (!obj || typeof obj !== 'object') return null;
      // 优先匹配常见命名
      const rectKeys = [
        'BlockRect',
        'CharRect',
        'ValueRect',
        'CellRect',
        'TableRect',
        'QrCodeRect',
        'BarCodeRect',
        'FigureRect',
        'StampRect',
        'Rect',
        'SubImageRect',
      ];
      for (const k of rectKeys) {
        const r = obj[k];
        if (r && typeof r.CenterX === 'number' && typeof r.CenterY === 'number' && typeof r.Width === 'number' && typeof r.Height === 'number') {
          const x = r.CenterX - r.Width / 2;
          const y = r.CenterY - r.Height / 2;
          return { x, y, width: r.Width, height: r.Height };
        }
      }
      // 兜底扫描任意 *Rect 字段
      for (const [k, v] of Object.entries(obj)) {
        if (k.toLowerCase().endsWith('rect') && v && typeof (v as any).CenterX === 'number' && typeof (v as any).CenterY === 'number' && typeof (v as any).Width === 'number' && typeof (v as any).Height === 'number') {
          const r: any = v;
          const x = r.CenterX - r.Width / 2;
          const y = r.CenterY - r.Height / 2;
          return { x, y, width: r.Width, height: r.Height };
        }
      }
      return null;
    };

    // 1) 先尝试 PrismWdsInfo / PrismWordsInfo
    const wordsInfo = PrismWdsInfo && PrismWdsInfo.length > 0 ? PrismWdsInfo : PrismWordsInfo;
    if (Array.isArray(wordsInfo) && wordsInfo.length > 0) {
      const rects: Rectangle[] = [];
      for (const w of wordsInfo) {
        const { Word, Pos } = w as any;
        if (!Pos || Pos.length < 2) continue;
        const xs = Pos.map((p: any) => p.X ?? p.x).filter((n: any) => typeof n === 'number');
        const ys = Pos.map((p: any) => p.Y ?? p.y).filter((n: any) => typeof n === 'number');
        if (!xs.length || !ys.length) continue;
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);
        rects.push({ x: minX, y: minY, width: maxX - minX, height: maxY - minY, text: Word ?? '', sensitive: false });
      }
      return [rects];
    }

    // 2) 兼容 SubImages 层的词信息（有些返回把 Prism* 放到 SubImages 内）
    if (Array.isArray(SubImages) && SubImages.length > 0) {
      const sub0: any = SubImages[0];
      const subPrism = Array.isArray(sub0?.PrismWdsInfo) && sub0.PrismWdsInfo.length > 0
        ? sub0.PrismWdsInfo
        : Array.isArray(sub0?.PrismWordsInfo) && sub0.PrismWordsInfo.length > 0
        ? sub0.PrismWordsInfo
        : undefined;
      if (Array.isArray(subPrism) && subPrism.length > 0) {
      const rects: Rectangle[] = [];
        for (const w of subPrism as any[]) {
          const text = (w as any).Word ?? '';
          const pos = (w as any).Pos;
          if (!Array.isArray(pos) || pos.length < 2) continue;
          const xs = pos.map((p: any) => p.X ?? p.x).filter((n: any) => typeof n === 'number');
          const ys = pos.map((p: any) => p.Y ?? p.y).filter((n: any) => typeof n === 'number');
        if (!xs.length || !ys.length) continue;
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);
        rects.push({
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
          text,
          sensitive: false,
        });
        }
        if (rects.length > 0) {
          // 使用阿里云OCR返回的图像尺寸进行归一化
          // 注意：不要使用PDF的点尺寸，因为上传的图像可能是高分辨率渲染的
          let imageWidth: number | undefined;
          let imageHeight: number | undefined;

          const pageObj: any = Array.isArray(data) ? data[0] : data;
          const subImg: any =
            pageObj?.SubImages && Array.isArray(pageObj.SubImages)
              ? pageObj.SubImages[0]
              : undefined;

          // 1) 优先使用API返回的图像尺寸字段
          // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
          imageWidth =
            pageObj?.Width ??
            pageObj?.ImageWidth ??
            subImg?.Width ??
            subImg?.ImageWidth;
          // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
          imageHeight =
            pageObj?.Height ??
            pageObj?.ImageHeight ??
            subImg?.Height ??
            subImg?.ImageHeight;

          if (this.debug && imageWidth && imageHeight) {
            console.log('ALIYUN_OCR_USING_API_IMAGE_DIMENSIONS', { imageWidth, imageHeight });
          }

          // 2) 若有 SubImagePoints，使用多边形范围
          const subPts: any[] | undefined = pageObj?.SubImagePoints;
          if ((!imageWidth || !imageHeight) && Array.isArray(subPts) && subPts.length >= 2) {
            const xs = subPts.map((p: any) => p.X ?? p.x).filter((n: any) => typeof n === 'number');
            const ys = subPts.map((p: any) => p.Y ?? p.y).filter((n: any) => typeof n === 'number');
            if (xs.length && ys.length) {
              const minX = Math.min(...xs);
              const maxX = Math.max(...xs);
              const minY = Math.min(...ys);
              const maxY = Math.max(...ys);
              imageWidth = Math.max(1, maxX - minX);
              imageHeight = Math.max(1, maxY - minY);
              if (this.debug) {
                console.log('ALIYUN_OCR_USING_SUBIMAGE_POINTS', { imageWidth, imageHeight });
              }
            }
          }

          // 3) 兜底：使用坐标最大边界计算图像尺寸（最可靠的方法）
          if (!imageWidth || !imageHeight) {
            const maxX = Math.max(...rects.map(r => r.x + r.width));
            const maxY = Math.max(...rects.map(r => r.y + r.height));
            imageWidth = Math.max(maxX, 1);
            imageHeight = Math.max(maxY, 1);
            if (this.debug) {
              console.log('ALIYUN_OCR_USING_CALCULATED_BOUNDS', { imageWidth, imageHeight, maxX, maxY });
            }
          }

          // 4) 如果传入了PDF尺寸但与计算的尺寸相差很大，说明单位不匹配，忽略传入的尺寸
          if (imageDimensions) {
            const ratio = imageWidth / imageDimensions.width;
            if (ratio < 0.5 || ratio > 2) {
              if (this.debug) {
                console.log('ALIYUN_OCR_IGNORING_PDF_DIMENSIONS', {
                  pdfDimensions: imageDimensions,
                  calculatedDimensions: { imageWidth, imageHeight },
                  ratio,
                  reason: 'Unit mismatch - PDF points vs image pixels',
                });
              }
            } else {
              // 如果比例接近，使用传入的PDF尺寸
              imageWidth = imageDimensions.width;
              imageHeight = imageDimensions.height;
              if (this.debug) {
                console.log('ALIYUN_OCR_USING_PROVIDED_DIMENSIONS', imageDimensions);
              }
            }
          }

          // 将像素坐标转换为归一化坐标[0,1]，与Google Vision API保持一致
          const normalizedRects = rects.map(rect => ({
            ...rect,
            x: rect.x / imageWidth,
            y: rect.y / imageHeight,
            width: rect.width / imageWidth,
            height: rect.height / imageHeight,
          }));

          if (this.debug && this.verbose) {
            console.log('ALIYUN_OCR_NORMALIZATION', {
              imageWidth,
              imageHeight,
              originalRects: rects.slice(0, 3),
              normalizedRects: normalizedRects.slice(0, 3),
            });
          }
          if (this.debug) console.log('ALIYUN_OCR_TRANSFORM_OUTPUT', [normalizedRects]);
          return [normalizedRects];
        }
      }
    }

    // 3) 兼容 SubImages.BlockInfo.BlockDetails（高精版返回）
    const sub: any = Array.isArray(SubImages) ? (SubImages as any[])[0] : undefined;
    const blocks: any[] | undefined = sub?.BlockInfo?.BlockDetails as any[] | undefined;
    if (Array.isArray(blocks) && blocks.length > 0) {
      const rects: Rectangle[] = [];
      for (const b of blocks as any[]) {
        const text = (b as any).BlockContent ?? '';

        // 1) 优先尝试BlockPoints（四点坐标）
        const blockPoints = (b as any).BlockPoints;
        if (Array.isArray(blockPoints) && blockPoints.length >= 4) {
          console.log('FOUND BlockPoints:', blockPoints);
          const xs = blockPoints.map((p: any) => p.X ?? p.x).filter((n: any) => typeof n === 'number');
          const ys = blockPoints.map((p: any) => p.Y ?? p.y).filter((n: any) => typeof n === 'number');
          if (xs.length >= 4 && ys.length >= 4) {
            const minX = Math.min(...xs);
            const maxX = Math.max(...xs);
            const minY = Math.min(...ys);
            const maxY = Math.max(...ys);
            rects.push({
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
          text,
          sensitive: false,
        });
            continue;
          }
        }

        // 1.1) BlockRect（中心点矩形）
        const blockCenterRect = extractBBoxFromAnyCenterRect(b);
        if (blockCenterRect) {
          rects.push({ ...blockCenterRect, text, sensitive: false });
          continue;
        }

        // 1.2) 检查BlockDetails中是否有其他坐标字段
        console.log('BlockDetail keys:', Object.keys(b));
        console.log('BlockDetail sample:', `${JSON.stringify(b).substring(0, 200)}...`);

        // 2) 尝试Boundary/Box格式
        const boundary =
          (b as any).BlockBoundary ||
          (b as any).Boundary ||
          (b as any).Box ||
          (b as any).BoundingBox;
        const left = (b as any).Left ?? (b as any).left ?? boundary?.Left ?? boundary?.left;
        const top =
          (b as any).Top ?? (b as any).top ?? boundary?.Top ?? boundary?.top;
        const width =
          (b as any).Width ??
          (b as any).width ??
          boundary?.Width ??
          boundary?.width;
        const height =
          (b as any).Height ??
          (b as any).height ??
          boundary?.Height ??
          boundary?.height;
        if ([left, top, width, height].every((n) => typeof n === 'number')) {
          rects.push({ x: left, y: top, width, height, text, sensitive: false });
          continue;
        }

        // 3) 最后尝试其他点格式
        const polyBBox = extractBBoxFromAnyPoints(b);
        if (polyBBox) {
          rects.push({ ...polyBBox, text, sensitive: false });
          continue;
        }

        // 4) 尝试字符级 CharInfos
        const chars: any[] | undefined = (b as any).CharInfos;
        if (Array.isArray(chars) && chars.length > 0) {
          for (const ch of chars) {
            const charText = (ch as any).CharContent ?? '';
            const charRect = extractBBoxFromAnyCenterRect(ch) || extractBBoxFromAnyPoints(ch);
            if (charRect) rects.push({ ...charRect, text: charText || text, sensitive: false });
          }
          continue;
        }
      }
      if (rects.length > 0) {
        // 优先使用阿里云返回的完整图像尺寸（最准确）
        let imageWidth: number | undefined;
        let imageHeight: number | undefined;

        const pageObj: any = Array.isArray(data) ? data[0] : data;

        // 1) 从API返回中获取完整图像尺寸
        imageWidth = pageObj?.Width ?? pageObj?.ImageWidth;
        imageHeight = pageObj?.Height ?? pageObj?.ImageHeight;

        if (imageWidth && imageHeight && this.debug) {
          console.log('ALIYUN_OCR_USING_API_IMAGE_SIZE_BLOCKINFO', { imageWidth, imageHeight });
        }

        // 2) 如果没有返回尺寸，使用坐标最大边界计算
        if (!imageWidth || !imageHeight) {
          const maxX = Math.max(...rects.map(r => r.x + r.width));
          const maxY = Math.max(...rects.map(r => r.y + r.height));
          imageWidth = Math.max(maxX, 1);
          imageHeight = Math.max(maxY, 1);

          if (this.debug) {
            console.log('ALIYUN_OCR_USING_CALCULATED_BOUNDS_BLOCKINFO', { imageWidth, imageHeight, maxX, maxY });
          }
        }

        // 3) 如果传入了PDF尺寸但与计算的尺寸相差很大，说明单位不匹配，忽略传入的尺寸
        if (imageDimensions) {
          const ratio = imageWidth / imageDimensions.width;
          if (ratio < 0.5 || ratio > 2) {
            if (this.debug) {
              console.log('ALIYUN_OCR_IGNORING_PDF_DIMENSIONS_BLOCKINFO', {
                pdfDimensions: imageDimensions,
                calculatedDimensions: { imageWidth, imageHeight },
                ratio,
              });
            }
          } else {
            // 如果比例接近，使用传入的PDF尺寸
            imageWidth = imageDimensions.width;
            imageHeight = imageDimensions.height;
            if (this.debug) {
              console.log('ALIYUN_OCR_USING_PROVIDED_DIMENSIONS_BLOCKINFO', imageDimensions);
            }
          }
        }

        // 将像素坐标转换为归一化坐标[0,1]，与Google Vision API保持一致
        const normalizedRects = rects.map(rect => ({
          ...rect,
          x: rect.x / imageWidth,
          y: rect.y / imageHeight,
          width: rect.width / imageWidth,
          height: rect.height / imageHeight,
        }));

        if (this.debug && this.verbose) {
          console.log('ALIYUN_OCR_NORMALIZATION', {
            imageWidth,
            imageHeight,
            originalRects: rects.slice(0, 3),
            normalizedRects: normalizedRects.slice(0, 3),
          });
        }
        if (this.debug) console.log('ALIYUN_OCR_TRANSFORM_OUTPUT', [normalizedRects]);
        return [normalizedRects];
      }
    }

    // 4) 兼容 Regions（部分返回形态）
    if (Array.isArray(Regions) && Regions.length > 0) {
      const rects: Rectangle[] = [];
      for (const r of Regions as any[]) {
        const lines = (r as any).Lines ?? [];
        for (const line of lines) {
          const text = (line as any).Text ?? '';
          const box = (line as any).Box ?? (line as any).BoundingBox;
          if (box && [box.Left, box.Top, box.Width, box.Height].every((n: any) => typeof n === 'number')) {
            rects.push({
              x: box.Left,
              y: box.Top,
              width: box.Width,
              height: box.Height,
              text,
              sensitive: false,
            });
            continue;
          }
          const polyBBox = extractBBoxFromAnyPoints(line);
          if (polyBBox) rects.push({ ...polyBBox, text, sensitive: false });
        }
      }
      console.log('ALIYUN_OCR_TRANSFORM_OUTPUT', [rects]);
      return [rects];
    }

    // 5) 无可解析坐标，返回空并打印原始
    if (this.debug && this.verbose) console.log('ALIYUN_OCR_RAW_FALLBACK', JSON.stringify(response));
    if (this.debug) console.log('ALIYUN_OCR_TRANSFORM_OUTPUT', [[]]);
    return [[]];
  }

  /**
   * 获取服务信息
   */
  getServiceInfo() {
    return {
      name: 'Aliyun OCR',
      region: 'china',
      version: '2021-07-07',
      capabilities: ['general_text', 'advanced_text', 'pdf_ocr'],
    };
  }
}

/**
 * 导出阿里云OCR检测函数，保持与Google Vision API相同的接口
 */
export const aliyunOCRDetectText = async ({
  gsImageUrl,
  fileUuid,
  base64,
  isPdf,
  imageDimensions,
}: {
  gsImageUrl?: string;
  fileUuid?: string;
  base64?: string;
  isPdf?: boolean;
  imageDimensions?: { width: number; height: number };
}): Promise<AliyunOCRResult> => {
  const aliyunOCR = new AliyunOCRService();
  if (base64) {
    return aliyunOCR.detectTextFromBase64({ base64 });
  }
  if (gsImageUrl) {
    if (isPdf || gsImageUrl.includes('.pdf') || gsImageUrl.includes('application/pdf')) {
      return aliyunOCR.detectTextFromPDF({ gsImageUrl, fileUuid: fileUuid ?? '', imageDimensions });
    }
    return aliyunOCR.detectTextFromImage({ imageUrl: gsImageUrl, imageDimensions });
  }
  return { data: null, originalResponse: null, error: new Error('No input provided for Aliyun OCR') };
};
