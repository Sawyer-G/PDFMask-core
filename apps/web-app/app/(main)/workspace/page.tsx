'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { ImageDropzone } from '@/components/image-dropzone';
import { SampleImage } from '@/utils/sample-images';
import { CONFIG } from '@/config';
import { WorkspaceSidebar } from './_components/workspace-sidebar';
import { useWorkspaceSidebar } from './_components/workspace-sidebar-context';
import { notifications } from '@mantine/notifications';
import { validateFileAgainstDevUploadLimits } from '@/utils/upload-limits';

export default function WorkspacePage() {
  const router = useRouter();
  const { sidebarWidth } = useWorkspaceSidebar();

  // 复用 Editor 组件中的文件上传逻辑
  const enforceUploadLimits = async (file: File) => {
    const validation = await validateFileAgainstDevUploadLimits(file);
    if (!validation.ok) {
      notifications.show({
        title: '上传受限',
        message: validation.message,
        color: 'red',
      });
      return false;
    }
    return true;
  };

  const onSetFile = async (f: File) => {
    if (!(await enforceUploadLimits(f))) {
      return;
    }
    const reader = new FileReader();

    if (f.type === 'application/pdf') {
      // PDF 文件：转换为 base64
      reader.readAsArrayBuffer(f);
      reader.onload = () => {
        const arrayBuffer = reader.result as ArrayBuffer;
        const base64String = btoa(
          new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
        );
        const base64Pdf = `data:application/pdf;base64,${base64String}`;

        // 保存文件信息到 sessionStorage
        sessionStorage.setItem('pendingFile', JSON.stringify({
          name: f.name,
          type: f.type,
          size: f.size,
          lastModified: f.lastModified,
          data: base64Pdf,
        }));

        // 跳转到编辑器
        router.push('/workspace/editor');
      };
    } else {
      // 图片文件：转换为 data URL
      reader.readAsDataURL(f);
      reader.onload = () => {
        const base64Image = reader.result as string;

        // 保存文件信息到 sessionStorage
        sessionStorage.setItem('pendingFile', JSON.stringify({
          name: f.name,
          type: f.type,
          size: f.size,
          lastModified: f.lastModified,
          data: base64Image,
        }));

        // 跳转到编辑器
      router.push('/workspace/editor');
      };
    }
  };

  // 复用 Editor 组件中的示例图片逻辑
  const onClickSampleImage = async (sampleImage: SampleImage) => {
    // 保存示例图片信息
    sessionStorage.setItem('pendingSampleImage', sampleImage);
    // 跳转到编辑器
    router.push('/workspace/editor');
  };

  // 阻止页面滚动
  useEffect(() => {
    const originalStyle = window.getComputedStyle(document.body).overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalStyle;
      document.documentElement.style.overflow = originalStyle;
    };
  }, []);

  return (
    <div
      className="h-screen bg-background flex flex-col overflow-hidden"
      style={{
        overscrollBehavior: 'none',
        touchAction: 'none',
      }}
    >
      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <WorkspaceSidebar />

        {/* Main Content */}
        <main
          className="flex-1 p-8 md:p-12 overflow-hidden transition-all duration-300"
          style={{ marginLeft: `${sidebarWidth}px` }}
        >
          <div className="max-w-4xl mx-auto">
            {/* Page Title */}
            <div className="mb-8">
            </div>

            {/* 使用 ImageDropzone 组件替换原有的上传区域 */}
            <div className="flex justify-center">
              <ImageDropzone
                setFile={onSetFile}
                onClickSampleImage={onClickSampleImage}
                containerProps={{
                  h: `calc(100vh - ${CONFIG.layout.headerHeight}px - 200px)`,
                }}
              />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
