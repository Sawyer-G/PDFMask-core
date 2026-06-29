// 服务端API路由，生成Swagger规范
import { NextResponse } from 'next/server';

// 直接定义Swagger规范，避免文件系统依赖
const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'PDFredact API',
    version: '1.0.0',
    description: 'PDF敏感信息处理API文档。提供文档分析、历史记录管理、支付处理和Webhook回调等功能。',
    contact: {
      name: 'API Support',
    },
  },
  tags: [
    {
      name: 'System',
      description: '系统相关API',
    },
    {
      name: 'Document Processing',
      description: '文档处理相关API',
    },
    {
      name: 'History',
      description: '历史记录管理API',
    },
    {
      name: 'Authentication',
      description: '认证相关API',
    },
    {
      name: 'Webhooks',
      description: 'Webhook回调处理API',
    },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: '使用 Supabase JWT Token 进行认证。Token 通过 Authorization header 传递：Authorization: Bearer {token}',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            example: false,
          },
          code: {
            type: 'string',
            description: '错误代码',
            example: '400-bad-request',
          },
          publicFacingMessage: {
            type: 'string',
            description: '面向用户的错误消息',
          },
          internalErrorCode: {
            type: 'string',
            description: '内部错误代码（可选）',
          },
        },
      },
      SuccessResponse: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            example: true,
          },
          code: {
            type: 'string',
            example: '200-success',
          },
          data: {
            type: 'object',
            description: '响应数据',
          },
        },
      },
    },
  },
  security: [
    {
      BearerAuth: [],
    },
  ],
  servers: [
    {
      url: 'http://localhost:3000',
      description: '开发环境',
    },
    {
      url: process.env.NEXT_PUBLIC_SITE_BASE_URL || 'https://your-domain.example.com',
      description: '生产环境',
    },
  ],
  paths: {
    '/api/health': {
      get: {
        summary: '健康检查',
        description: '检查服务状态和配置有效性',
        tags: ['System'],
        security: [], // 健康检查不需要认证
        responses: {
          200: {
            description: '服务状态正常',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    code: { type: 'string' },
                    data: {
                      type: 'object',
                      properties: {
                        service: { type: 'string' },
                        version: { type: 'string' },
                        region: { type: 'string' },
                        isValid: { type: 'boolean' },
                        status: { type: 'string' },
                        timestamp: { type: 'string', format: 'date-time' },
                      },
                    },
                  },
                },
              },
            },
          },
          500: {
            description: '服务器内部错误',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: false },
                    code: { type: 'string' },
                    publicFacingMessage: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/analyze-image': {
      post: {
        summary: '分析图片中的敏感信息',
        description: '使用OCR技术识别图片中的文本，并通过规则和AI模型检测用户指定的敏感信息类别。支持预定义的敏感类别（如姓名、手机号、身份证等）和用户自定义类别。',
        tags: ['Document Processing'],
        security: [
          {
            BearerAuth: [],
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['imageUrl'],
                properties: {
                  imageUrl: {
                    type: 'string',
                    format: 'uri',
                    description: 'Base64编码的图片或PDF数据URL',
                    example: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...',
                  },
                  selectedCategories: {
                    type: 'array',
                    items: { type: 'string' },
                    description: '用户选择的敏感信息类别ID列表。可选值：name（姓名）、phone_number（手机号）、age（年龄）、gender（性别）、id_number（身份证）、email（邮箱）、address（地址）、date（日期）、bank_card（银行卡）、passport（护照）',
                    example: ['name', 'phone_number', 'age'],
                  },
                  customCategories: {
                    type: 'array',
                    items: { type: 'string' },
                    description: '用户自定义的敏感信息类别名称列表',
                    example: ['学号', '工号'],
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: '分析成功',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    code: { type: 'string', example: '200-success' },
                    data: {
                      type: 'object',
                      properties: {
                        rectangles: {
                          type: 'array',
                          description: '按页组织的矩形框数组，每页是一个矩形数组',
                          items: {
                            type: 'array',
                            items: {
                              type: 'object',
                              properties: {
                                text: {
                                  type: 'string',
                                  description: 'OCR识别的文本内容',
                                },
                                boundingBox: {
                                  type: 'object',
                                  properties: {
                                    x: { type: 'number', description: '矩形框左上角X坐标' },
                                    y: { type: 'number', description: '矩形框左上角Y坐标' },
                                    width: { type: 'number', description: '矩形框宽度' },
                                    height: { type: 'number', description: '矩形框高度' },
                                  },
                                },
                                sensitive: {
                                  type: 'boolean',
                                  description: '是否为敏感信息',
                                },
                                labels: {
                                  type: 'array',
                                  items: { type: 'string' },
                                  description: '匹配到的敏感信息类别标签列表',
                                  example: ['name', 'phone_number'],
                                },
                              },
                            },
                          },
                        },
                        statistics: {
                          type: 'object',
                          description: '敏感信息统计结果',
                          properties: {
                            total: {
                              type: 'number',
                              description: '总敏感信息数量（去重后的文本数量）',
                              example: 15,
                            },
                            byCategory: {
                              type: 'object',
                              additionalProperties: { type: 'number' },
                              description: '按类别统计的数量',
                              example: {
                                name: 3,
                                phone_number: 5,
                                email: 2,
                                id_number: 4,
                                age: 1,
                              },
                            },
                            selectedCategories: {
                              type: 'array',
                              items: { type: 'string' },
                              description: '用户选择的敏感信息类别列表',
                              example: ['name', 'phone_number', 'email'],
                            },
                            customCategories: {
                              type: 'array',
                              items: { type: 'string' },
                              description: '用户自定义的敏感信息类别列表',
                              example: ['学号', '工号'],
                            },
                            details: {
                              type: 'object',
                              description: '按类别统计的详细信息（用于未来扩展）',
                              additionalProperties: {
                                type: 'object',
                                properties: {
                                  count: { type: 'number' },
                                  samples: {
                                    type: 'array',
                                    items: { type: 'string' },
                                    description: '示例文本列表（可选，用于未来扩展）',
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
                examples: {
                  success: {
                    summary: '成功分析结果（包含类别标签和统计信息）',
                    value: {
                      success: true,
                      code: '200-success',
                      data: {
                        rectangles: [
                          [
                            {
                              text: '姓名',
                              boundingBox: { x: 100, y: 50, width: 80, height: 20 },
                              sensitive: true,
                              labels: [],
                            },
                            {
                              text: '张三',
                              boundingBox: { x: 200, y: 50, width: 60, height: 20 },
                              sensitive: true,
                              labels: ['name'],
                            },
                            {
                              text: '13800138000',
                              boundingBox: { x: 100, y: 80, width: 120, height: 20 },
                              sensitive: true,
                              labels: ['phone_number'],
                            },
                            {
                              text: 'zhangsan@example.com',
                              boundingBox: { x: 100, y: 110, width: 180, height: 20 },
                              sensitive: true,
                              labels: ['email'],
                            },
                          ],
                        ],
                        statistics: {
                          total: 3,
                          byCategory: {
                            name: 1,
                            phone_number: 1,
                            email: 1,
                          },
                          selectedCategories: ['name', 'phone_number', 'email'],
                          customCategories: [],
                          details: {
                            name: { count: 1 },
                            phone_number: { count: 1 },
                            email: { count: 1 },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          400: {
            description: '请求参数错误',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: false },
                    code: { type: 'string', example: '400-bad-request' },
                    publicFacingMessage: { type: 'string' },
                  },
                },
              },
            },
          },
          429: {
            description: '请求频率限制',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: false },
                    code: { type: 'string', example: '429-too-many-requests' },
                    internalErrorCode: { type: 'string' },
                    publicFacingMessage: { type: 'string' },
                  },
                },
              },
            },
          },
          500: {
            description: '服务器内部错误',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: false },
                    code: { type: 'string', example: '500-internal-server-error' },
                    publicFacingMessage: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/history': {
      get: {
        summary: '获取处理历史列表',
        description: '分页获取用户的文件处理历史记录，支持搜索和状态过滤',
        tags: ['History'],
        security: [
          {
            BearerAuth: [],
          },
        ],
        parameters: [
          {
            in: 'query',
            name: 'limit',
            schema: { type: 'integer', default: 20 },
            description: '每页返回数量',
          },
          {
            in: 'query',
            name: 'cursor',
            schema: { type: 'string' },
            description: '分页游标（上一页最后一条记录的ID）',
          },
          {
            in: 'query',
            name: 'search',
            schema: { type: 'string' },
            description: '搜索文件名关键词',
          },
          {
            in: 'query',
            name: 'status',
            schema: { type: 'string', enum: ['processing', 'completed', 'failed'] },
            description: '按状态过滤',
          },
          {
            in: 'query',
            name: 'startDate',
            schema: { type: 'string', format: 'date-time' },
            description: '起始时间',
          },
          {
            in: 'query',
            name: 'endDate',
            schema: { type: 'string', format: 'date-time' },
            description: '结束时间',
          },
        ],
        responses: {
          200: {
            description: '获取成功',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: {
                        items: {
                          type: 'array',
                          items: {
                            type: 'object',
                            properties: {
                              id: { type: 'string' },
                              file_name: { type: 'string' },
                              status: { type: 'string', enum: ['processing', 'completed', 'failed'] },
                              created_at: { type: 'string', format: 'date-time' },
                              updated_at: { type: 'string', format: 'date-time' },
                              num_pages: { type: 'integer' },
                              redacted_entity_count: { type: 'integer' },
                            },
                          },
                        },
                        nextCursor: { type: 'string', nullable: true },
                      },
                    },
                  },
                },
              },
            },
          },
          401: {
            description: '未授权',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: false },
                    code: { type: 'string', example: '401-unauthorized' },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        summary: '创建处理历史记录',
        description: '保存一条新的文件处理历史记录，包括脱敏文件和原始文件',
        tags: ['History'],
        security: [
          {
            BearerAuth: [],
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['fileName', 'redactedFile'],
                properties: {
                  fileName: { type: 'string', example: 'document.pdf' },
                  numPages: { type: 'integer', example: 5 },
                  redactedEntityCount: { type: 'integer', example: 12 },
                  redactedFile: {
                    type: 'object',
                    properties: {
                      base64: { type: 'string', description: 'Base64编码的脱敏文件' },
                      contentType: { type: 'string', example: 'application/pdf' },
                    },
                  },
                  originalFile: {
                    type: 'object',
                    properties: {
                      base64: { type: 'string', description: 'Base64编码的原始文件' },
                      contentType: { type: 'string', example: 'application/pdf' },
                    },
                  },
                  editableSnapshot: {
                    type: 'object',
                    description: '可编辑的快照数据（JSON格式）',
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: '创建成功',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: {
                        historyId: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
          400: {
            description: '请求参数错误',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: false },
                    code: { type: 'string', example: '400-bad-request' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/history/stats': {
      get: {
        summary: '获取历史统计信息',
        description: '获取用户累计处理的文件数和敏感信息保护数',
        tags: ['History'],
        security: [
          {
            BearerAuth: [],
          },
        ],
        responses: {
          200: {
            description: '获取成功',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: {
                        totalFiles: { type: 'integer', example: 35 },
                        totalEntities: { type: 'integer', example: 427 },
                      },
                    },
                  },
                },
              },
            },
          },
          401: {
            description: '未授权',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: false },
                    code: { type: 'string', example: '401-unauthorized' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/history/{historyId}': {
      get: {
        summary: '获取历史记录详情',
        description: '获取指定历史记录的详细信息',
        tags: ['History'],
        security: [
          {
            BearerAuth: [],
          },
        ],
        parameters: [
          {
            in: 'path',
            name: 'historyId',
            required: true,
            schema: { type: 'string' },
            description: '历史记录ID',
          },
        ],
        responses: {
          200: {
            description: '获取成功',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        file_name: { type: 'string' },
                        status: { type: 'string' },
                        created_at: { type: 'string', format: 'date-time' },
                        num_pages: { type: 'integer' },
                        redacted_entity_count: { type: 'integer' },
                        editable_snapshot: { type: 'object' },
                      },
                    },
                  },
                },
              },
            },
          },
          404: {
            description: '记录不存在',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: false },
                    code: { type: 'string', example: '400-bad-request' },
                  },
                },
              },
            },
          },
        },
      },
      patch: {
        summary: '更新历史记录',
        description: '更新历史记录的状态、统计信息或快照',
        tags: ['History'],
        security: [
          {
            BearerAuth: [],
          },
        ],
        parameters: [
          {
            in: 'path',
            name: 'historyId',
            required: true,
            schema: { type: 'string' },
            description: '历史记录ID',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  status: { type: 'string', enum: ['processing', 'completed', 'failed'] },
                  redactedEntityCount: { type: 'integer' },
                  editableSnapshot: { type: 'object' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: '更新成功',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                  },
                },
              },
            },
          },
        },
      },
      delete: {
        summary: '删除历史记录',
        description: '软删除指定的历史记录',
        tags: ['History'],
        security: [
          {
            BearerAuth: [],
          },
        ],
        parameters: [
          {
            in: 'path',
            name: 'historyId',
            required: true,
            schema: { type: 'string' },
            description: '历史记录ID',
          },
        ],
        responses: {
          200: {
            description: '删除成功',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/history/{historyId}/download': {
      get: {
        summary: '下载脱敏文件',
        description: '获取脱敏文件的下载链接（签名URL）',
        tags: ['History'],
        security: [
          {
            BearerAuth: [],
          },
        ],
        parameters: [
          {
            in: 'path',
            name: 'historyId',
            required: true,
            schema: { type: 'string' },
            description: '历史记录ID',
          },
        ],
        responses: {
          200: {
            description: '获取下载链接成功',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: {
                        downloadUrl: { type: 'string', format: 'uri' },
                        expiresIn: { type: 'integer', example: 3600, description: '链接有效期（秒）' },
                      },
                    },
                  },
                },
              },
            },
          },
          404: {
            description: '文件不存在',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: false },
                    code: { type: 'string', example: '400-bad-request' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/history/{historyId}/report': {
      get: {
        summary: '下载脱敏报告',
        description: '获取脱敏报告的下载链接（功能预留，暂未开放）',
        tags: ['History'],
        security: [
          {
            BearerAuth: [],
          },
        ],
        parameters: [
          {
            in: 'path',
            name: 'historyId',
            required: true,
            schema: { type: 'string' },
            description: '历史记录ID',
          },
        ],
        responses: {
          200: {
            description: '功能未开放',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: false },
                    publicFacingMessage: { type: 'string', example: '报告功能正在开发中，敬请期待' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/auth/session': {
      get: {
        summary: '获取当前用户会话',
        description: '获取当前已认证用户的会话信息',
        tags: ['Authentication'],
        security: [
          {
            BearerAuth: [],
          },
        ],
        responses: {
          200: {
            description: '获取成功',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    code: { type: 'string', example: '200-success' },
                    data: {
                      type: 'object',
                      properties: {
                        user: {
                          type: 'object',
                          properties: {
                            id: { type: 'string', description: '用户ID' },
                            email: { type: 'string', format: 'email', description: '用户邮箱' },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          401: {
            description: '未授权',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: false },
                    code: { type: 'string', example: '401-unauthorized' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/webhooks/stripe': {
      post: {
        summary: 'Stripe Webhook处理',
        description: '处理Stripe支付相关的webhook事件',
        tags: ['Webhooks'],
        security: [], // Webhook 使用签名验证，不需要 Bearer Token
        parameters: [
          {
            in: 'header',
            name: 'Stripe-Signature',
            required: true,
            schema: {
              type: 'string',
            },
            description: 'Stripe签名验证头',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                description: 'Stripe webhook事件数据',
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Webhook处理成功',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    received: { type: 'boolean', example: true },
                  },
                },
              },
            },
          },
          400: {
            description: '请求错误',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: false },
                    code: { type: 'string', example: '400-bad-request' },
                    publicFacingMessage: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/webhooks/paddle': {
      post: {
        summary: 'Paddle Webhook处理',
        description: '处理Paddle支付相关的webhook事件。支持Paddle Billing API（新版）和Classic API（向后兼容）。',
        tags: ['Webhooks'],
        security: [], // Webhook 使用签名验证，不需要 Bearer Token
        parameters: [
          {
            in: 'header',
            name: 'Paddle-Signature',
            required: false,
            schema: {
              type: 'string',
            },
            description: 'Paddle签名验证头（Billing API使用）',
          },
          {
            in: 'header',
            name: 'paddle-signature',
            required: false,
            schema: {
              type: 'string',
            },
            description: 'Paddle签名验证头（小写，Billing API使用）',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                description: 'Paddle Billing API webhook事件数据（JSON格式）',
                properties: {
                  event_id: { type: 'string', description: '事件ID' },
                  event_type: { type: 'string', description: '事件类型，如 transaction.completed, subscription.created 等' },
                  occurred_at: { type: 'string', format: 'date-time', description: '事件发生时间' },
                  data: { type: 'object', description: '事件数据' },
                },
              },
            },
            'application/x-www-form-urlencoded': {
              schema: {
                type: 'object',
                description: 'Paddle Classic API webhook事件数据（URL-encoded格式）',
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Webhook处理成功',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    received: { type: 'boolean', example: true },
                  },
                },
              },
            },
          },
          401: {
            description: '签名验证失败',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    error: { type: 'string', example: 'Invalid signature' },
                  },
                },
              },
            },
          },
          503: {
            description: '商业模块不可用',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    error: { type: 'string', example: 'Commercial module not available' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/webhooks/zpay': {
      get: {
        summary: 'zpay Webhook处理',
        description: '处理zpay支付回调事件（支付宝/微信支付）。zpay使用GET请求发送回调，参数在URL查询字符串中。',
        tags: ['Webhooks'],
        security: [], // Webhook 使用签名验证，不需要 Bearer Token
        parameters: [
          {
            in: 'query',
            name: 'sign',
            required: true,
            schema: { type: 'string' },
            description: 'MD5签名',
          },
          {
            in: 'query',
            name: 'trade_status',
            required: true,
            schema: { type: 'string', enum: ['TRADE_SUCCESS', 'TRADE_CLOSED'] },
            description: '交易状态',
          },
          {
            in: 'query',
            name: 'out_trade_no',
            required: true,
            schema: { type: 'string' },
            description: '商户订单号',
          },
          {
            in: 'query',
            name: 'trade_no',
            required: true,
            schema: { type: 'string' },
            description: 'zpay交易号',
          },
          {
            in: 'query',
            name: 'total_amount',
            required: true,
            schema: { type: 'string' },
            description: '交易金额',
          },
          {
            in: 'query',
            name: 'notify_type',
            required: false,
            schema: { type: 'string', enum: ['notify', 'return'] },
            description: '通知类型：notify（异步通知）或 return（页面跳转）',
          },
        ],
        responses: {
          200: {
            description: '处理成功',
            content: {
              'text/plain': {
                schema: {
                  type: 'string',
                  example: 'success',
                },
              },
            },
          },
          400: {
            description: '请求参数错误',
            content: {
              'text/plain': {
                schema: {
                  type: 'string',
                  example: 'Missing sign parameter',
                },
              },
            },
          },
          401: {
            description: '签名验证失败',
            content: {
              'text/plain': {
                schema: {
                  type: 'string',
                  example: 'Invalid signature',
                },
              },
            },
          },
        },
      },
    },
  },
};

export async function GET() {
  try {
    return NextResponse.json(swaggerSpec);
  } catch (error) {
    console.error('Error generating Swagger spec:', error);
    return NextResponse.json(
      { error: 'Failed to generate API documentation', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
